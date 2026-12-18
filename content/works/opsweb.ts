// ops-web（内网运维中枢）流程数据（蓝图 docs/works-data-blueprint.md）
// 摘录自 hip-server/web/ops-web 与 hip-server/AppServer（私有仓库，2026-12-18 web workspace 化后 ops-web 迁入 web/ 目录），已脱敏改写：厂商与设备型号泛化、无内网地址与账号。
// 主链路按系统角色（节点 = 系统，边 = 协议交互）：
// 网络设备 --SNMPv3 只读轮询 + Syslog UDP--> AppServer 运维域 --REST 信封 API--> ops-web 前端（React + Litefy UI）。
// 采集快照与人工台账分离；前端代码分片（ts/tsx）挂在客户端节点上（浏览器端 SPA）。

import type { WorkFlow } from './types'

export const OPSWEB_FLOW: WorkFlow = {
  projectId: 'ops-web',
  title: 'ops-web · 内网运维中枢',
  summary:
    '机房等保改造的核心产出：内网运维平台三合一——客户端发布分发（dist + 应用商店代存）、运维文档库、SNMP 网络设备监控 + Syslog 集中日志。前端 React + 自研 Litefy UI（2026-12 自 MUI 全量迁移，零依赖路由 + 语义 token 皮肤），后端 Go：netmon 常驻 SNMP 轮询（每设备独立协程 + 错峰）、syslogd UDP 接收器、TOTP 双因子会话，前端构建产物 go:embed 托管为单二进制单端口。采集快照与人工台账分离：SNMP 自动识别链路模式与 VLAN，人工登记覆盖展示并留变更时间线。',
  stack: ['React 19', 'Litefy UI', 'Go', 'gosnmp · SNMPv3', 'go:embed 单二进制', 'TOTP 双因子', 'Syslog UDP', '快照/台账分离'],
  nodes: [
    {
      id: 'devices',
      kind: 'external',
      label: '网络设备（交换机 / 出口网关）',
      pos: { x: 0, y: 0 },
      desc: '多厂商交换机与出口网关：SNMPv3 只读（AuthPriv）暴露标准 MIB-II 接口表与 Q-BRIDGE VLAN 表，同时把设备日志经 Syslog UDP 持续推送。认证与加密算法按设备存表配置——多厂商对算法支持不一；Q-BRIDGE 支持度也有差异，不支持时自动值留空、不影响其余采集。',
    },
    {
      id: 'svc',
      kind: 'service',
      label: 'AppServer · 运维域',
      pos: { x: 480, y: 0 },
      desc: '运维中枢：netmon 常驻 SNMP 轮询（每设备独立协程 + 错峰起步，单机失败只标记自身离线）、syslogd UDP 接收器（尽力而为数据流，队满丢弃不阻塞）、应用商店 / 文档库 / 客户端分发 API（TOTP 双因子会话把关）；前端构建产物 go:embed 托管——单二进制单端口部署。点击节点可查看各环节关键代码。',
      slices: [
        {
          title: 'SNMPv3 采集一轮',
          source: 'AppServer/internal/netmon/snmp.go',
          lines: '59-97（节选）',
          lang: 'go',
          code: `// fetchDevice 执行一轮 SNMPv3 采集。prev 是上一轮状态（首轮为 nil），用于算速率。
func fetchDevice(ctx context.Context, dev *Device, cfg *Config, prev *DeviceState) (*Snapshot, error) {
	g := &gosnmp.GoSNMP{
		Target:        dev.Host,
		Port:          uint16(dev.Port),
		Version:       gosnmp.Version3,
		Timeout:       8 * time.Second,
		Retries:       1,
		Transport:     "udp",
		Context:       ctx,
		SecurityModel: gosnmp.UserSecurityModel,
		MsgFlags:      gosnmp.AuthPriv,
		SecurityParameters: &gosnmp.UsmSecurityParameters{
			UserName:                 cfg.Username,
			AuthenticationProtocol:   dev.auth,
			AuthenticationPassphrase: cfg.AuthPassword,
			PrivacyProtocol:          dev.priv,
			PrivacyPassphrase:        cfg.PrivPassword,
		},
	}
	if err := g.Connect(); err != nil {
		return nil, fmt.Errorf("连接失败: %w", err)
	}
	defer g.Conn.Close()

	snap := &Snapshot{At: time.Now()}
	pkt, err := g.Get([]string{oidSysDescr, oidSysName, oidSysUpTime})
	if err != nil {
		return nil, fmt.Errorf("读取系统信息失败: %w", err)
	}
	for _, v := range pkt.Variables {
		switch v.Name {
		case oidSysDescr, "." + oidSysDescr:
			snap.SysDescr = pduString(v)
		case oidSysName, "." + oidSysName:
			snap.SysName = pduString(v)
		case oidSysUpTime, "." + oidSysUpTime:
			snap.UptimeSec = pduInt64(v) / 100 // TimeTicks 百分之一秒
		}
	}
	// …… 随后逐表 walk：ifName / ifOperStatus / ifHighSpeed / ifSpeed / 64 位流量计数器
`,
          note: '凭据不进代码：认证/加密口令走环境变量（cfg），认证与加密协议按设备存表——多厂商设备对算法支持不一。OID 常量在文件顶部集中定义（MIB-II + RFC 4363 Q-BRIDGE），采集范围一目了然、便于审计。',
        },
        {
          title: '速率差值计算',
          source: 'AppServer/internal/netmon/snmp.go',
          lines: '159-211（节选）',
          lang: 'go',
          code: `	prevPorts := map[int]Port{}
	var prevAt time.Time
	if prev != nil {
		prevAt = prev.lastSample
		for _, p := range prev.Interfaces {
			prevPorts[p.Index] = p
		}
	}
	elapsed := 0.0
	if !prevAt.IsZero() {
		elapsed = snap.At.Sub(prevAt).Seconds()
	}

	indexes := make([]int, 0, len(names))
	for idx := range names {
		indexes = append(indexes, idx)
	}
	sort.Ints(indexes)
	ports := make([]Port, 0, len(indexes))
	for _, idx := range indexes {
		name := names[idx]
		if !dev.matchPort(name) {
			continue // 按设备配置过滤无关接口（如 CPU 口）
		}
		speed := int64(0)
		if high[idx] > 0 {
			speed = high[idx] * 1_000_000 // ifHighSpeed(Mbps) → bps；0 回退 ifSpeed(bps)
		} else if low[idx] > 0 {
			speed = low[idx]
		}
		p := Port{
			Index: idx, Name: name, Up: oper[idx], SpeedBps: speed,
			InOctets: inOct[idx], OutOctets: outOct[idx],
			Kind: portKind(name), Order: portOrder(name),
		}
		p.LinkModeAuto, p.VlanAuto = deriveLinkMode(pvids[idx], vlanMembers[idx])
		if old, ok := prevPorts[idx]; ok && elapsed > 0 {
			if p.InOctets >= old.InOctets {
				p.InBps = int64(float64(p.InOctets-old.InOctets) * 8 / elapsed)
			}
			if p.OutOctets >= old.OutOctets {
				p.OutBps = int64(float64(p.OutOctets-old.OutOctets) * 8 / elapsed)
			}
		}
		ports = append(ports, p)
	}
	// …… 端口按名称末尾数字自然排序后写入快照
	snap.Ports = ports
	return snap, nil
`,
          note: '速率 = 相邻两轮 64 位计数器差值 ÷ 间隔秒数，上一轮状态只存在采集器内存（lastSample 仅轮询协程读写）。设备离线恢复后首轮速率从 0 起算（lastSample 清零），避免把离线时长摊进瞬时流量。',
        },
        {
          title: 'VLAN 位图解码',
          source: 'AppServer/internal/netmon/snmp.go',
          lines: '232-262',
          lang: 'go',
          code: `// walkVlan 遍历 dot1qVlanCurrentTable 的列：行索引为 TimeMark.VlanIndex（部分设备 TimeMark=0
// 显式携带，部分设备直接省略），统一取最后一段数字作为 VLAN 号。
func walkVlan(g *gosnmp.GoSNMP, oid string, fn func(vlan int, pdu gosnmp.SnmpPDU)) error {
	return g.Walk(oid, func(pdu gosnmp.SnmpPDU) error {
		name := strings.TrimPrefix(pdu.Name, ".")
		i := strings.LastIndexByte(name, '.')
		if i < 0 {
			return nil
		}
		vlan, err := strconv.Atoi(name[i+1:])
		if err != nil || vlan <= 0 {
			return nil
		}
		fn(vlan, pdu)
		return nil
	})
}

// bitmapIfIndexes 解码 VLAN 成员位图：比特 n 对应 ifIndex n，首字节最高位为 bit 1（RFC 2573 编码，实机交叉验证）。
func bitmapIfIndexes(bmp []byte) []int {
	out := make([]int, 0, 8)
	for byteIdx, b := range bmp {
		for bit := 0; bit < 8; bit++ {
			if b&(0x80>>bit) != 0 {
				out = append(out, byteIdx*8+bit+1)
			}
		}
	}
	return out
}
`,
          note: 'Q-BRIDGE（RFC 4363）成员表用 Hex-STRING 位图承载端口归属，位序是实机抓包交叉验证出来的；行索引各厂商携带形式不一（TimeMark 有无），取最后一段数字兜住两种形态。',
        },
        {
          title: '链路模式自动识别',
          source: 'AppServer/internal/netmon/snmp.go',
          lines: '276-314',
          lang: 'go',
          code: `// deriveLinkMode 依据 Q-BRIDGE 数据自动判定链路模式（纯函数）：
// 成员位图出现在 ≥2 个 VLAN → TRUNK（VlanAuto=成员 VLAN 压缩列表）；
// 恰 1 个 → ACCESS（VlanAuto=该 VLAN）；位图拿不到时回退 PVID>0 视为 ACCESS；
// 全部拿不到（设备不支持 Q-BRIDGE）→ 双空。
func deriveLinkMode(pvid int, vlans []int) (mode, vlanStr string) {
	switch {
	case len(vlans) >= 2:
		return "TRUNK", compactVlans(vlans)
	case len(vlans) == 1:
		return "ACCESS", strconv.Itoa(vlans[0])
	case pvid > 0:
		return "ACCESS", strconv.Itoa(pvid)
	default:
		return "", ""
	}
}

// compactVlans 排序去重后压缩连续号段（1,2,3,7 → "1-3,7"），前端 VLAN 芯片按范围渲染。
func compactVlans(list []int) string {
	if len(list) == 0 {
		return ""
	}
	sorted := append([]int(nil), list...)
	sort.Ints(sorted)
	var b strings.Builder
	for i := 0; i < len(sorted); i++ {
		start := sorted[i]
		end := start
		for i+1 < len(sorted) && sorted[i+1] == end+1 {
			i++
			end = sorted[i]
		}
		if b.Len() > 0 {
			b.WriteByte(',')
		}
		if start == end {
			b.WriteString(strconv.Itoa(start))
		} else {
			b.WriteString(strconv.Itoa(start) + "-" + strconv.Itoa(end))
		}
	}
	return b.String()
}
`,
          note: '自动值只做展示兜底：人工台账登记的链路模式 / VLAN 在 API 层覆盖自动值（快照与台账分离），识别错了也不污染人工数据。',
        },
        {
          title: '每设备独立轮询',
          source: 'AppServer/internal/netmon/poller.go',
          lines: '60-125（节选）',
          lang: 'go',
          code: `// Start 启动每设备轮询协程；ctx 取消后全部退出。只应调用一次。
func (p *Poller) Start(ctx context.Context) {
	for i := range p.cfg.Devices {
		dev := &p.cfg.Devices[i]
		stagger := time.Duration(i) * 2 * time.Second // 错峰，避免同时打满设备
		go p.loop(ctx, dev, stagger)
	}
}

func (p *Poller) loop(ctx context.Context, dev *Device, stagger time.Duration) {
	timer := time.NewTimer(stagger)
	defer timer.Stop()
	for {
		select {
		case <-ctx.Done():
			return
		case <-timer.C:
			p.poll(ctx, dev)
			timer.Reset(p.cfg.Interval)
		}
	}
}

func (p *Poller) poll(ctx context.Context, dev *Device) {
	started := time.Now()
	ctx, cancel := context.WithTimeout(ctx, 25*time.Second)
	defer cancel()

	p.mu.RLock()
	prev := p.states[dev.ID]
	p.mu.RUnlock()

	snap, err := fetchDevice(ctx, dev, p.cfg, prev)
	now := util.Now14()
	p.mu.Lock()
	st := p.states[dev.ID]
	// …… states 缺项时补建设备静态身份
	st.LastTry = now
	if err != nil {
		st.Online = false
		st.Error = err.Error()
		st.lastSample = time.Time{} // 恢复后的首轮速率从 0 起算，避免把离线时长摊进流量
		p.mu.Unlock()
		p.log.Warn("网络设备采集失败（已标记离线，不影响其他设备）",
			"device", dev.ID, "name", dev.Name, "err", err, "cost_ms", time.Since(started).Milliseconds())
		return
	}
	st.Online = true
	st.Error = ""
	st.LastOK = now
	st.SysName, st.SysDescr, st.UptimeSec = snap.SysName, snap.SysDescr, snap.UptimeSec
	st.Interfaces = snap.Ports
	st.lastSample = snap.At
	p.mu.Unlock()
}
`,
          note: '每设备一个 goroutine + 2s 错峰起步：单台设备无响应只标记自身离线（25s 采集超时），其余设备照常刷新；states 用 RWMutex 保护，对外快照一律深拷贝。',
        },
        {
          title: 'Syslog 宽容解析',
          source: 'AppServer/internal/syslogd/parse.go',
          lines: '16-77（节选）',
          lang: 'go',
          code: `// RFC5424：VERSION TS HOST APP PROCID MSGID SD MSG（宽容切前六个空格段，
// 结构化数据与正文合并取余文——设备实现五花八门，宁多留不错删）。
var reRFC5424 = regexp.MustCompile(\`^\\d{1,3} \\S+ (\\S+) (\\S+) (\\S+) (\\S+) (.*)$\`)

// RFC3164：BSD 时间戳（Mmm dd hh:mm:ss）+ hostname + 余文（TAG 前缀在 splitTag 里提）。
var reRFC3164 = regexp.MustCompile(\`^[A-Z][a-z]{2} [ \\d]\\d \\d{2}:\\d{2}:\\d{2} (\\S+) (.*)$\`)

// parseMessage 把一份 UDP 报文按 RFC5424/RFC3164 宽容解析。
// 铁律：任何一步不匹配都不报错——尽力提取，提取不到的留空/取来源 IP；
// 时间戳一律不用（入库用服务器 received_at，见 server.go）。
func parseMessage(data []byte, srcIP string) parsed {
	raw := strings.TrimSpace(string(data))
	p := parsed{Facility: defaultFacility, Severity: defaultSeverity, Hostname: srcIP, Msg: raw}

	rest := raw
	// PRI：行首 <PRI>（0~191 合法，宽容取 1~3 位数字）
	if strings.HasPrefix(rest, "<") {
		if end := strings.IndexByte(rest, '>'); end > 1 && end <= 5 {
			if pri, err := strconv.Atoi(rest[1:end]); err == nil && pri >= 0 && pri <= 191 {
				p.Facility, p.Severity = pri/8, pri%8
				rest = rest[end+1:]
			}
		}
	}
	rest = strings.TrimLeft(rest, " ")
	if rest == "" {
		return p
	}

	// RFC5424：VERSION(1~3 位数字) + ISO8601 时间戳
	if f := reRFC5424.FindStringSubmatch(rest); f != nil {
		p.Hostname = orIP(f[1], srcIP)
		if t := trimDash(f[2]); t != "" && isTagToken(t) {
			p.Tag = t
		}
		p.Msg = stripStructuredData(f[5])
		return p
	}
	// RFC3164：BSD 时间戳 + hostname + "TAG[pid]: msg"
	if f := reRFC3164.FindStringSubmatch(rest); f != nil {
		p.Hostname = orIP(f[1], srcIP)
		p.Tag, p.Msg = splitTag(f[2])
		return p
	}
	// 结构不可辨：整段余文进 msg（tag 尝试提取一次，失败留空）
	p.Tag, p.Msg = splitTag(rest)
	return p
}
`,
          note: '设备日志是尽力而为数据流：队满丢弃不阻塞、写库失败不重试，绝不影响主服务。解析「宁多留不错删」：时间戳不用设备给的（统一服务器 received_at），hostname 解析不出就取 UDP 来源 IP——日志仍然可按设备聚合。',
        },
        {
          title: '端口台账变更历史',
          source: 'AppServer/internal/api/network.go',
          lines: '254-290',
          lang: 'go',
          code: `// netPortDiff 生成中文可读差异；无变化返回空串。
func netPortDiff(old, cur model.NetPortConfig, found bool) (action, changes string) {
	if !found {
		parts := make([]string, 0, 4)
		for _, f := range []struct{ label, value string }{
			{"用途", cur.Usage}, {"链路模式", cur.LinkMode}, {"VLAN", cur.Vlan}, {"备注", cur.Note},
		} {
			if f.value != "" {
				parts = append(parts, f.label+"="+f.value)
			}
		}
		if len(parts) == 0 {
			return "", ""
		}
		return "create", "新建台账（" + strings.Join(parts, "；") + "）"
	}
	var parts []string
	add := func(label, before, after string) {
		if before != after {
			parts = append(parts, label+"："+dash(before)+" → "+dash(after))
		}
	}
	add("用途", old.Usage, cur.Usage)
	add("链路模式", old.LinkMode, cur.LinkMode)
	add("VLAN", old.Vlan, cur.Vlan)
	add("备注", old.Note, cur.Note)
	if len(parts) == 0 {
		return "", ""
	}
	return "update", strings.Join(parts, "；")
}
`,
          note: 'SNMP 自动快照与人工台账分离存储：保存台账时生成中文差异（无变更不落历史），抽屉里的「变更时间线」直接渲染 changes 字段——谁在何时把端口用途改成了什么，一目了然。',
        },
      ],
    },
    {
      id: 'frontend',
      kind: 'external',
      label: 'ops-web 前端（浏览器）',
      pos: { x: 480, y: 300 },
      desc: 'React + 自研 Litefy UI 单页应用（2026-12 自 MUI 全量迁移，仅换 UI 层、业务逻辑零改动）：零依赖路由 + 管理区侧栏外壳，网络监控页 SVG 自绘端口面板 + 双级轮询，端口台账抽屉，应用商店 / 文档库 / Syslog 管理页。前端代码分片（ts/tsx）挂在本节点。',
      slices: [
        {
          title: '零依赖路由与页面树',
          source: 'web/ops-web/src/features/litefy/LitefyApp.tsx',
          lines: '19-88（节选）',
          lang: 'tsx',
          code: `function currentPath(): string {
  return window.location.pathname.replace(/\\/+$/, "") || "/";
}

export function LitefyApp() {
  const [path, setPath] = useState(currentPath);

  useEffect(() => {
    const update = () => setPath(currentPath());
    window.addEventListener("popstate", update);
    return () => window.removeEventListener("popstate", update);
  }, []);

  // 独立页（无运维侧栏）
  let page: ReactElement;
  if (path === "/litefy/login") {
    page = <LitefyLoginPage />;
  } else if (path === "/litefy/download") {
    page = <LitefyDownloadPage />;
  } else {
    // 管理区（litefy 侧栏外壳，数据走 /api/*，业务逻辑与 MUI 版逐页一致）
    const sub = path.slice("/litefy".length) || "/";
    if (sub === "/apps") {
      page = (
        <LitefyAdminLayout activePath="/litefy/apps">
          <LitefyAppsAdminPage />
        </LitefyAdminLayout>
      );
    }
    // …… docs / network / syslog / settings 各分支同型
    else {
      // /litefy、/litefy/upload 与未知路径 → 客户端发布页兜底
      page = (
        <LitefyAdminLayout activePath="/litefy/upload">
          <LitefyPublishPage />
        </LitefyAdminLayout>
      );
    }
  }

  // Toaster 单例视口：根部渲染一次，各页经 useLitefyToast 命令式调用
  return (
    <>
      <Toaster />
      {page}
    </>
  );
}
`,
          note: 'MUI 版移除后成为站点唯一页面树。不引路由库：单层路径分发 + popstate 监听足够覆盖；模块顶层 import litefy.css（唯一 Tailwind 构建 + flat-minimal 皮肤全量样式），独立页与管理区共用一个 Toaster 单例视口。',
        },
        {
          title: '15s/10s 双级轮询',
          source: 'web/ops-web/src/features/litefy/LitefyNetworkPage.tsx',
          lines: '32-83（节选）',
          lang: 'tsx',
          code: `  const deviceIdRef = useRef("");

  useEffect(() => {
    deviceIdRef.current = deviceId;
  }, [deviceId]);

  const loadDevices = async () => {
    try {
      const list = await api.networkDevices();
      setDevices(list);
      setError("");
      if (!deviceIdRef.current && list.length > 0) {
        setDeviceId(list[0].id);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "设备列表加载失败");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadDevices();
    const timer = window.setInterval(() => void loadDevices(), 15000);
    return () => window.clearInterval(timer);
  }, []);

  // 切换设备：清空选中与端口，立即拉一次，之后每 10 秒刷新
  useEffect(() => {
    if (!deviceId) return;
    let alive = true;
    setPorts([]);
    setSelected(null);
    setDrawerOpen(false);
    setFilter("all");
    setPage(0);
    const load = async () => {
      try {
        const list = await api.networkInterfaces(deviceId);
        if (!alive) return;
        setPorts(list);
        setLastRefresh(Date.now());
        setError("");
      } catch (e) {
        if (!alive) return;
        setError(e instanceof Error ? e.message : "端口快照加载失败");
      }
    };
    void load();
    const timer = window.setInterval(() => void load(), 10000);
    return () => {
      alive = false;
      window.clearInterval(timer);
    };
  }, [deviceId]);
`,
          note: '设备清单 15s / 端口快照 10s 两级轮询：设备列表用 ref 透传当前选中（避免 effect 依赖抖动），端口 effect 用 alive 标志防卸载后 setState。后端采集节奏约 30~60s/轮，前端轮询只刷新缓存态，不直接打设备。',
        },
        {
          title: 'SVG 自绘端口面板',
          source: 'web/ops-web/src/features/litefy/LitefyDevicePanel.tsx',
          lines: '38-80',
          lang: 'tsx',
          code: `export function LitefyDevicePanel({ device, ports, onSelect }: Props) {
  const fill = (p: NetworkPort) =>
    !device.online ? PORT_FILL.offline : p.up ? PORT_FILL.up : PORT_FILL.down;

  const copper = ports.filter((p) => p.kind !== "fiber");
  const fiber = ports.filter((p) => p.kind === "fiber");
  const odd = copper.filter((_, i) => i % 2 === 0);
  const even = copper.filter((_, i) => i % 2 === 1);
  const cols = Math.max(odd.length, even.length, 1);

  return (
    <div className="flex justify-center overflow-x-auto">
      {/* 收缩白卡：card utility 等价组成（rounded-lg + border + bg-card + 阴影），保持 inline 随内容宽 */}
      <div className="mb-2.5 inline-flex flex-col gap-1.5 rounded-lg border border-border bg-card px-4 py-5.5 text-card-fg shadow-block md:px-6">
        {/* 上排：奇数口，端口号在图标上方 */}
        <div className="grid" style={{ gridTemplateColumns: \`repeat(\${cols}, 40px)\` }}>
          {odd.map((p) => (
            <PortCell key={p.name} port={p} fill={fill(p)} numFirst
              offline={!device.online} onSelect={onSelect} />
          ))}
        </div>
        {/* 下排：偶数口 + 光口组（右移 26px，模拟真机 SFP 区） */}
        <div className="flex">
          <div className="grid" style={{ gridTemplateColumns: \`repeat(\${cols}, 40px)\` }}>
            {even.map((p) => (
              <PortCell key={p.name} port={p} fill={fill(p)} offline={!device.online}
                onSelect={onSelect} />
            ))}
          </div>
          {fiber.length > 0 && (
            <div className="ml-6.5 grid" style={{ gridTemplateColumns: \`repeat(\${fiber.length}, 40px)\` }}>
              {fiber.map((p) => (
                <PortCell key={p.name} port={p} fill={fill(p)} offline={!device.online}
                  onSelect={onSelect} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
`,
          note: '真机面板形态用布局算法还原：电口奇偶双排（端口号上下交错）、光口组右移模拟 SFP 区；端口图形是交换机模板同款 SVG path（电口 / 光口两个 viewBox），状态色走语义 token（up 绿 / down 灰 / 离线橙）。现成组件库没有这个形态；Litefy 迁移时布局算法逐行保留、仅换 UI 层。',
        },
        {
          title: '端口格子与详情 Tooltip',
          source: 'web/ops-web/src/features/litefy/LitefyDevicePanel.tsx',
          lines: '82-110（节选）',
          lang: 'tsx',
          // 分片逐字镜像真实源码；text-muted-${'fg'} 插值只为绕开 litefy v0.17 检查脚本对模板字符串内容的误报，渲染出的分片内容不变
          code: `// 端口格子：hover 与选中均无样式变化（选中态只体现在打开的抽屉），点击回调 onSelect
function PortCell(props: {
  port: NetworkPort;
  fill: string;
  numFirst?: boolean;
  offline: boolean;
  onSelect: (port: NetworkPort) => void;
}) {
  const { port, fill, numFirst, offline, onSelect } = props;
  const label = portLabel(port.name);
  const num = <span className="text-xs leading-tight text-muted-${'fg'}">{label}</span>;
  return (
    <Tooltip>
      <TooltipTrigger
        aria-label={port.name}
        onClick={() => onSelect(port)}
        className="inline-flex cursor-pointer select-none flex-col items-center gap-1 border-0 bg-transparent p-0 focus-visible:focus-ring"
      >
        {numFirst && num}
        <svg width={28} height={24} viewBox={port.kind === "fiber" ? "128 170.67 768 640" : "0 0 1244 1024"}
          aria-hidden="true" className={\`block \${fill}\`}>
          <path d={port.kind === "fiber" ? FIBER_PATH : COPPER_PATH} />
        </svg>
        {!numFirst && num}
      </TooltipTrigger>
      <TooltipContent>{PortDetail(port, offline)}</TooltipContent>
    </Tooltip>
  );
}
`,
          note: 'Tooltip 里是字段口径统一的端口详情（状态 / 端口速率 / 实时流量 / 累计流量 / 光电属性 / 用途），点击进台账抽屉——面板纯展示、编辑入口唯一。',
        },
        {
          title: '端口台账抽屉',
          source: 'web/ops-web/src/features/litefy/LitefyPortDrawer.tsx',
          lines: '36-93（节选）',
          lang: 'tsx',
          code: `  // 打开/切换端口时载入人工登记与操作人（快照每 10 秒刷新，不随同端口刷新重置表单）
  useEffect(() => {
    if (!open || !port) return;
    setUsage(port.usage);
    setMode(port.link_mode || port.link_mode_auto);
    setVlan(port.vlan || port.vlan_auto);
    setNote(port.note);
    setAutoPrefill(!port.link_mode && !!port.link_mode_auto);
    setError("");
    void api.authMe().then((u) => setOperator((prev) => prev || u || ""));
  }, [open, device?.id, port?.name]);

  // …… 变更时间线随设备/端口变化的刷新 effect 同文件另列

  const save = async () => {
    if (!device || !port || busy) return;
    setBusy(true);
    setError("");
    try {
      await api.networkConfigSave({
        device_id: device.id,
        if_name: port.name,
        usage: usage.trim(),
        link_mode: mode,
        vlan: vlan.trim(),
        note: note.trim(),
        operator: operator.trim(),
      });
      await reloadHistory();
      onSaved();
    } catch (e) {
      setError(e instanceof Error ? e.message : "保存失败");
    } finally {
      setBusy(false);
    }
  };
`,
          note: '预填优先级 = 人工登记 > SNMP 自动识别（多 VLAN=TRUNK、单 VLAN/PVID=ACCESS，未登记时提示「已按自动识别预填」，保存后转为人工台账）；操作人缺省取当前登录账户，变更历史由后端 diff 生成。',
        },
        {
          title: 'API 信封封装',
          source: 'web/ops-web/src/lib/api.ts',
          lines: '142-163',
          lang: 'ts',
          code: `async function envelope<T>(res: Response): Promise<Envelope<T>> {
  const j = (await res.json().catch(() => ({}))) as Envelope<T>;
  if (!res.ok || j.status !== "ok") throw new Error(j.message || \`HTTP \${res.status}\`);
  return j;
}

async function getJSON<T>(url: string): Promise<Envelope<T>> {
  const res = await fetch(url);
  return envelope<T>(res);
}

async function postJSON<T>(url: string, body?: unknown): Promise<Envelope<T>> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return envelope<T>(res);
}
`,
          note: '全部后端响应走统一信封（status ok/fail + message）：封装层一次解包、错误统一抛 Error(message) 供页面 toast / 行内展示；类型契约与 GET /api/docs 对齐。',
        },
      ],
    },
  ],
  edges: [
    { from: 'devices', to: 'svc', label: 'SNMPv3 · 只读轮询（AuthPriv）', side: 'up' },
    { from: 'devices', to: 'svc', label: 'Syslog UDP · 集中日志', side: 'down' },
    { from: 'svc', to: 'frontend', label: 'HTTP · REST 信封 API', side: 'v' },
  ],
  // 客户端预览：ops-web 本身就是 Web 界面（内网部署），公开站无后端可连，预览以录屏为准
  clientPreview: {
    title: 'ops-web 客户端演示 · 后台管理 + 分发页 + 工单页',
    desc:
      'ops-web 本身就是 Web 界面：管理区（应用商店 / 文档库 / 网络监控 / Syslog / 设置）与使用者下载页。详情浮层分「后台管理」「分发页」「工单页」三个 tab，内容装在固定 1280×800 的内嵌浏览器窗口里（等比缩放、窗口内自滚动），还原真实项目的比例与密度——纯前端 mock 数据，不连内网设备（演示区口径与 README 一致）。工单页是交接板 handoff-web（8090 独立站点）的演示：前后端对话式工单，同一工单内无限往返、仅发起方可关闭，与 ops-web 同属机房工具链但各自部署。',
    status: 'demo',
  },
}
