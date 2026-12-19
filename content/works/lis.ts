// LIS 后端流程数据（蓝图 docs/works-data-blueprint.md）
// 摘录自 hip-server/lis-service（私有仓库），已脱敏改写：厂商与设备型号泛化、无内网地址与账号。
// 主链路按系统角色（节点 = 系统，边 = 协议交互）：
// 检验设备 --TCP/MLLP--> LIS 采集服务 --事务幂等入库--> 检验结果库 --HTTP--> AppServer / 商用 HIS。
// ACK 回路（AA/AE）作为往返边保留；服务内部实现（切帧 / 解析 / 分发 / handler / ACK 构造）
// 不拆节点，全部收进「LIS 采集服务」节点的分片 tab。

import type { WorkFlow } from './types'

export const LIS_FLOW: WorkFlow = {
  projectId: 'lis',
  title: 'LIS · MLLP / HL7 接收入库',
  summary:
    '常驻 TCP 采集服务：接收检验设备的 HL7 v2 报文（MLLP 帧传输），字节层切帧、结构化解析后按设备分发到 handler，主表 + 明细单事务幂等入库，并按决策表回 AA/AEK；患者信息不从设备接收（PID 段只记日志不解析），检验结果由自研客户端（hip-client 检验工作站）经 HTTP 直接查询内嵌结果库——不依赖也不直连商用 HIS。全链路对设备重发、粘包半包、编码差异、优雅停机都有明确策略。',
  stack: ['Go', 'MLLP 切帧', 'HL7 v2 解析', 'TCP 常驻服务', '幂等入库 (report_key)', 'SQLite/PostgreSQL 双方言', '优雅停机'],
  nodes: [
    {
      id: 'device',
      kind: 'external',
      label: '检验设备',
      pos: { x: 0, y: 0 },
      desc: '多款主流检验设备（血球仪 / 生化等）：以 TCP 客户端身份推送检验结果，标准 MLLP 帧，个别老旧设备只能行模式；收到 AA 即停止重发，收到 AE 按自身策略重试。',
    },
    {
      id: 'svc',
      kind: 'service',
      label: 'LIS 采集服务',
      pos: { x: 480, y: 0 },
      desc: 'lis-service 常驻 TCP 服务：每连接独立读循环 → MLLP 字节层切帧 → HL7 结构化解析 → 按设备标识分发 handler → 决策表回 ACK，主表+明细单事务幂等入库（内嵌结果库，SQLite / PostgreSQL 双方言）。未知设备一律走标准兜底 handler（零假设：不设检验分类、不做 LOINC 转换）；PID 段只记日志不解析（患者信息不从设备来）。点击节点可查看各环节关键代码。',
      slices: [
        {
          title: 'TCP 读循环',
          source: 'lis-service/internal/server/server.go',
          lines: '100-140（节选）',
          lang: 'go',
          code: `// serveConn 单连接读循环：循环读取（每次 ≤4096 字节）追加进切帧器，
// 读超时断开释放连接；连接结束时处理切帧器残留。
func (s *Server) serveConn(ctx context.Context, c net.Conn) {
	defer c.Close()
	remote := c.RemoteAddr().String()
	log := s.Log.With("remote", remote)
	log.Debug("设备连接建立")

	fr := mllp.NewFramer(log)
	buf := make([]byte, 4096)
	for {
		_ = c.SetReadDeadline(time.Now().Add(s.Cfg.ReadTimeout))
		n, err := c.Read(buf)
		if n > 0 {
			msgs := fr.Extract(buf[:n])
			for _, d := range msgs {
				s.processMessage(ctx, c, log, d)
			}
		}
		if err != nil {
			// 连接收尾：切帧器残留尽力处理（设备半包后断线的场景）
			for _, d := range fr.Flush() {
				s.processMessage(ctx, c, log, d)
			}
			if isTimeout(err) {
				log.Info("读超时，断开连接")
			} else if errors.Is(err, io.EOF) {
				log.Debug("对端关闭连接")
			} else if ctx.Err() == nil {
				log.Info("连接异常断开", "err", err)
			}
			return
		}
	}
}`,
          note: '优雅停机在 Run 层：收到 SIGINT/SIGTERM 后停止接收 → 关闭全部连接（处理中的消息会完成；未完整消息由设备重发，幂等兜底）。',
        },
        {
          title: 'MLLP 切帧',
          source: 'lis-service/internal/mllp/framer.go',
          lines: '44-94',
          lang: 'go',
          code: `// Extract 追加新收到的字节并提取所有完整消息。
func (f *Framer) Extract(chunk []byte) []*Decoded {
	f.buf = append(f.buf, chunk...)

	var out []*Decoded
	for {
		start := bytes.IndexByte(f.buf, StartByte)
		if start < 0 {
			break
		}
		tail := bytes.Index(f.buf[start+1:], []byte{EndByte1, EndByte2})
		if tail < 0 {
			// 半截帧：从起始符起整体保留，等下一个包
			rest := append([]byte(nil), f.buf[start:]...)
			if len(rest) > maxRetainedFrame {
				f.debug("半帧超限丢弃", "bytes", len(rest))
				rest = nil
			}
			f.buf = rest
			f.sawMLLP = true
			return out
		}
		payload := f.buf[start+1 : start+1+tail]
		out = append(out, decode(payload))
		f.buf = f.buf[start+1+tail+2:]
		f.sawMLLP = true
	}

	if len(f.buf) > 0 {
		if f.sawMLLP {
			// MLLP 连接中不含起始符的杂散字节：丢弃，避免无限累积
			f.debug("丢弃MLLP连接中的非帧数据", "bytes", len(f.buf))
			f.buf = f.buf[:0]
			return out
		}
		if len(out) == 0 {
			// 降级路径：整个缓冲区按文本行聚合
			text := f.buf
			f.buf = nil
			return lineMode(decode(text))
		}
	}
	return out
}`,
          note: '标准帧 0x0B + 报文 + 0x1C 0x0D，必须在字节层数组上切帧（先解码再找标记会破坏控制字符）；半截消息留缓冲区等下一包，天然消化粘包/半包。解码产出含实际编码（gbk/latin-1），回 ACK 按同编码回包——设备的编码习惯由设备决定，服务端只跟随。',
        },
        {
          title: '行模式兜底',
          source: 'lis-service/internal/mllp/framer.go',
          lines: '115-142',
          lang: 'go',
          code: `// lineMode 行模式聚合（兼容降级，仅兜底）：缓冲区无 MLLP 标记时按文本行切分、
// 以 MSH 行为消息起点聚合；MSH 行之前的杂散行丢弃。
// 此模式对 TCP 分包脆弱，有条件一律要求设备配 MLLP。
func lineMode(d *Decoded) []*Decoded {
	text := strings.ReplaceAll(d.Content, "\\r\\n", "\\n")
	text = strings.ReplaceAll(text, "\\r", "\\n")

	var out []*Decoded
	var cur []string
	flush := func() {
		if len(cur) > 0 {
			msg := strings.Join(cur, "\\r")
			out = append(out, &Decoded{Content: msg, Codec: d.Codec, RawLen: len(msg)})
			cur = nil
		}
	}
	for _, ln := range strings.Split(text, "\\n") {
		ln = strings.Trim(ln, " \\t\\v\\f")
		if ln == "" {
			continue
		}
		if strings.HasPrefix(ln, "MSH") {
			flush()
		} else if len(cur) == 0 {
			continue
		}
		cur = append(cur, ln)
	}
	flush()
	return out
}`,
        },
        {
          title: 'HL7 解析',
          source: 'lis-service/internal/hl7/message.go',
          lines: '26-46 + 85-99',
          lang: 'go',
          code: `// Parse 解析 HL7 文本：按 \\r 切段；每段去首尾空白、按 | 切字段；
// 字段数 < 2 的段跳过。解析是结构性的，业务有效性（必须有 OBR 和有效 OBX）由 handler 判定。
func Parse(text string) *Message {
	m := &Message{ComponentSep: '^'}
	for _, line := range strings.Split(text, "\\r") {
		line = util.Clean(line)
		if line == "" {
			continue
		}
		fields := strings.Split(line, "|")
		if len(fields) < 2 {
			continue
		}
		seg := &Segment{Name: fields[0], Fields: fields, ComponentSep: m.ComponentSep}
		if seg.Name == "MSH" && len(fields[1]) > 0 {
			m.ComponentSep = fields[1][0]
			seg.ComponentSep = m.ComponentSep
		}
		m.Segments = append(m.Segments, seg)
	}
	return m
}

// Field 按字段号取值，遵循蓝图下标偏移规则（最易错点）：
//   - MSH 段：split 下标 = HL7 字段号 − 1（MSH-1 是分隔符本身）；
//   - 其他段：split 下标 = HL7 字段号。
//
// 越界返回空串。
func (s *Segment) Field(n int) string {
	if s == nil {
		return ""
	}
	idx := n
	if s.Name == "MSH" {
		idx = n - 1
	}
	if idx < 0 || idx >= len(s.Fields) {
		return ""
	}
	return s.Fields[idx]
}`,
          note: '组件分隔符取自 MSH-2 首字符（默认 ^），不写死——个别设备自定义分隔符也能正确切组件。',
        },
        {
          title: '分发 + ACK 决策',
          source: 'lis-service/internal/server/server.go',
          lines: '141-187（节选）',
          lang: 'go',
          code: `// processMessage 分发入口固定流程：解析 → 设备标识 → 分发 → 决策表回 ACK。
func (s *Server) processMessage(ctx context.Context, c net.Conn, log *slog.Logger, d *mllp.Decoded) {
	msg := hl7.Parse(d.Content)

	device := msg.SendingDevice(s.Cfg.DeviceMSHField)

	// 无发送设备标识 → AE（决策表）
	if device == "" {
		log.Error("消息无发送设备标识")
		s.sendACK(c, msg, hl7.AckCodeAE, d.Codec, log)
		return
	}

	// 分发表：未知设备一律走兜底 handler（设备专属 handler 按 MSH 标识注册）
	h := s.Registry.Get(device)
	res, err := h.Handle(msg)
	if err != nil {
		// 解析失败（缺 OBR / 无有效 OBX）也要回 AE
		log.Error("消息解析失败", "err", err)
		s.sendACK(c, msg, hl7.AckCodeAE, d.Codec, log)
		return
	}
	if res == nil {
		// handler 判定重复（幂等）→ AA
		log.Info("数据已存在", "detail", "handler判定重复")
		s.sendACK(c, msg, hl7.AckCodeAA, d.Codec, log)
		return
	}

	// 主表+明细单事务写入
	dup, err := s.Store.InsertReport(ctx, res.Report, res.Items)
	if err != nil {
		log.Error("入库失败", "report_key", res.Report.ReportKey, "err", err)
		s.sendACK(c, msg, hl7.AckCodeAE, d.Codec, log)
		return
	}
	if dup {
		// report_key 重复（设备重发）→ AA（幂等：让设备停止重发）
		s.sendACK(c, msg, hl7.AckCodeAA, d.Codec, log)
		return
	}
	s.sendACK(c, msg, hl7.AckCodeAA, d.Codec, log)
}`,
          note: 'AA 用于成功与幂等重复——重复回 AA 是让设备停止重发的关键：NAK 会刺激部分设备无限重发。',
        },
        {
          title: '标准 handler',
          source: 'lis-service/internal/handler/standard.go',
          lines: '73-155（节选）',
          lang: 'go',
          code: `// handleBase 公共解析：有效性判定 + 主表构建 + 基础明细映射。
// 兜底路径零假设：不设检验分类、不做 LOINC 转换，item_code/item_name 保留报文原值。
// 所有未知设备走此路径；设备专属 handler 可内嵌复用其标准解析。
func (h *Standard) handleBase(msg *hl7.Message) (*Result, []*hl7.Segment, error) {
	msh := msg.MSH()
	if msh == nil {
		return nil, nil, errors.New("消息缺少 MSH 段")
	}
	device := util.Clean(msh.Field(h.DeviceMSHField))

	if pids := msg.All("PID"); len(pids) > 0 {
		// PID 只记日志不解析（患者信息不来自设备——隐私设计，设备侧无患者主档）
		h.Log.Debug("收到PID段，仅记录不解析", "count", len(pids))
	}

	obr := msg.First("OBR")
	if obr == nil {
		return nil, nil, ErrMissingOBR
	}

	// OBX 明细：仅收 OBX-2 ∈ {NM}（数值型，可配置放宽文本型）
	var items []*model.Item
	var obxSegs []*hl7.Segment
	seq := 0
	for _, obx := range msg.All("OBX") {
		vt := strings.ToUpper(util.Clean(obx.Field(2)))
		if vt != "NM" && (!h.AcceptTextOBX || !textValueTypes[vt]) {
			continue
		}
		seq++
		it := &model.Item{ItemIndex: seq}
		// item_code = OBX-3 第一组件；item_name = OBX-3 第二组件（无则空），保留设备原名
		if comps := obx.Components(3); len(comps) > 0 {
			it.ItemCode = util.Clean(comps[0])
			if len(comps) > 1 {
				it.ItemName = util.Clean(comps[1])
			}
		}
		it.ResultValue = util.Clean(obx.Field(5))
		it.Unit = util.Clean(obx.Field(6))
		it.RefRange = util.Clean(obx.Field(7))
		it.Hint = util.Clean(obx.Field(8))
		items = append(items, it)
		obxSegs = append(obxSegs, obx)
	}
	if len(items) == 0 {
		return nil, nil, ErrNoValidOBX
	}

	rep := &model.Report{
		SendingDevice: device,
		Collector:     util.Clean(obr.Field(11)),
		SampleSource:  util.Clean(obr.Field(15)),
		TestCategory:  util.Clean(obr.Field(24)),
	}

	rep.SampleID = util.Clean(obr.Field(3))
	if rep.SampleID == "" {
		// 设备不发样本号 → 自动排号：当天该设备 max(可转整数的样本号) + 1
		id, err := h.autoSampleID(device)
		if err != nil {
			return nil, nil, err
		}
		rep.SampleID = id
	}

	// OBR-7 采集时间：抽纯数字转整数；缺失时用服务器当前时间兜底（保证幂等键时间段非空）
	rep.CollectTime, _ = util.DigitsToInt(util.Clean(obr.Field(7)))
	if rep.CollectTime == 0 {
		rep.CollectTime = h.now14()
	}

	// 幂等键 {设备}_{样本号}_{采集时间纯数字}
	rep.ReportKey = fmt.Sprintf("%s_%s_%d", rep.SendingDevice, rep.SampleID, rep.CollectTime)
	return &Result{Report: rep, Items: items}, obxSegs, nil
}`,
        },
        {
          title: 'ACK 报文构造',
          source: 'lis-service/internal/hl7/ack.go',
          lines: '24-50（注释改写）',
          lang: 'go',
          code: `// BuildACK 构造 ACK 报文（MSH+MSA 两段，各以 \\r 结尾）：
//
//	MSH|^~\\&|{ack_app}|{ack_facility}|{原msh发送应用}|{原msh发送设施}|{now}||ACK^ACK|{原msh消息控制ID}|P|2.3.1\\r
//	MSA|{AA 或 AE}|{原msh消息控制ID}\\r
//
// 编码字符取原 MSH-2；消息控制 ID 取原 MSH-10；
// 原 MSH 缺段或无控制 ID 时无法构造 → 返回错误（调用方丢弃消息 + ERROR 日志，不回包）。
func BuildACK(m *Message, code, ackApp, ackFacility string, now time.Time) (string, error) {
	if m == nil || m.MSH() == nil {
		return "", ErrNoMSH
	}
	msh := m.MSH()
	ctrl := util.Clean(msh.Field(10))
	if ctrl == "" {
		return "", ErrNoControlID
	}
	msh2 := msh.Field(2)
	if msh2 == "" {
		msh2 = "^~\\\\&"
	}
	return fmt.Sprintf(
		"MSH|%s|%s|%s|%s|%s|%s||ACK^ACK|%s|P|2.3.1\\rMSA|%s|%s\\r",
		msh2, ackApp, ackFacility,
		msh.Field(3), msh.Field(4), // 原发送应用/设施 → ACK MSH-5/6
		now.Format("20060102150405"),
		ctrl,
		code, ctrl,
	), nil
}`,
        },
        {
          title: '事务幂等入库',
          source: 'lis-service/internal/store/store.go',
          lines: '85-140（节选）',
          lang: 'go',
          code: `// InsertReport 主表+明细单事务提交，同生共死。
// report_key 已存在时返回 duplicate=true（幂等，设备重发场景 → 回 AA）。
// observed_time/created_at 在此强制赋值为服务器当前时间，调用方传入值被覆盖。
func (b *base) InsertReport(ctx context.Context, r *model.Report, items []*model.Item) (bool, error) {
	if r == nil {
		return false, errors.New("报告对象为空")
	}
	if r.ReportKey == "" {
		return false, errors.New("report_key 为空")
	}

	now := util.Now14()
	r.ObservedTime = now
	r.CreatedAt = now
	if r.Matched == "" {
		r.Matched = "0"
	}

	tx, err := b.db.BeginTx(ctx, nil)
	if err != nil {
		return false, fmt.Errorf("开启事务失败: %w", err)
	}
	defer func() { _ = tx.Rollback() }()

	// 事务内幂等检查：report_key 已存在 → 回滚返回"重复"
	var one int
	switch err := tx.QueryRowContext(ctx, b.d.rebind(qDup), r.ReportKey).Scan(&one); {
	case err == nil:
		b.log.Info("数据已存在", "report_key", r.ReportKey)
		return true, nil
	case errors.Is(err, sql.ErrNoRows):
		// 未重复，继续插入
	default:
		return false, fmt.Errorf("幂等查询失败: %w", err)
	}
	// …… 主表/明细插入与事务提交（唯一冲突同样识别为重复，依赖 dialect.isUniqueViolation）
	return false, nil
}`,
          note: '业务 SQL 只写标准语义（? 占位符），方言差异（$n 改写、DDL、唯一冲突错误码 23505）全部收敛在 dialect 实现——测试可用 SQLite，生产用 PostgreSQL。',
        },
      ],
    },
    {
      id: 'client',
      kind: 'external',
      label: '检验工作站（hip-client）',
      pos: { x: 480, y: 300 },
      desc: '自研 Tauri 桌面客户端（hip-client）的检验工作站模块：检验结果查询与审核界面，经 HTTP 直接读取采集服务的内嵌结果库——自研客户端直连自研服务，不经商用 HIS。前端代码分片（ts/tsx）后续挂在本节点。',
    },
  ],
  edges: [
    { from: 'device', to: 'svc', label: 'TCP · MLLP/HL7', side: 'up' },
    { from: 'svc', to: 'device', label: 'MLLP · ACK 回执', side: 'down' },
    { from: 'svc', to: 'client', label: 'HTTP · 结果查询', side: 'v' },
  ],
  // 客户端预览：hip-client（Tauri）检验工作站 → 已移植为可交互 Web demo（components/works/LisPreview.tsx）
  clientPreview: {
    title: 'hip-client · 检验工作站（Web Demo）',
    desc: '检验科客户端 LIS 工作台：关联报告（待关联报告筛选 + 从门诊医嘱 / 体检登记选患者关联 + 报告单预览打印）、手工登记（模板选择 → 表单 → 预览 → 打印 / 提交，支持 HIS 医嘱填充与体检名单导入）、历史报告、模板编辑与 LOINC 项目字典。服务端无界面可预览，预览归客户端。',
    status: 'demo',
    plan: '演示数据 · Mock：界面按 hip-client 临床模式逐屏复刻，所有操作只写本页状态，不连院内服务；患者、报告与机构均为编造样例。',
  },
}
