// PACS 后端流程数据（蓝图 docs/works-data-blueprint.md）
// 摘录自 hip-server/dicom-server（私有仓库），已脱敏改写：厂商名泛化、无内网地址与账号。
// 主链路按系统角色（节点 = 系统，边 = 协议交互）：
// 商用 HIS --HTTP 申请单--> 影像服务器 --C-FIND WorkList--> DR 设备 --C-STORE 影像回传--> 影像服务器 --HTTP--> 工作站。
// server 内部实现（排期查询 / 协议路由 / 落盘策略）不拆节点，全部收进「影像服务器」节点的分片 tab。

import type { WorkFlow } from './types'

export const PACS_FLOW: WorkFlow = {
  projectId: 'pacs',
  title: 'PACS · WorkList / C-STORE',
  summary:
    '手写的 DICOM 网络协议栈（PDU / DIMSE / 数据集编码三层自实现，不依赖第三方 DICOM 库）。链路即上图：外购商用 HIS 把检查申请单经 HTTP 落库；DR 设备登记时 C-FIND 查 WorkList（患者信息自动进设备免手输），拍摄后以 C-STORE 回传影像，服务端校验后原子落盘；工作站再经 HTTP 浏览。协议栈是「数据库进得来、设备连得上、影像落得了盘」的完整闭环。',
  stack: ['Go', 'DICOM 协议栈自实现', 'Modality WorkList SCP', 'Storage SCP', 'PostgreSQL (pgx)', 'GB18030 字符集', '原子落盘'],
  nodes: [
    {
      id: 'his',
      kind: 'external',
      label: '商用 HIS',
      pos: { x: 0, y: 0 },
      desc: '外购商用 HIS：检查申请单的唯一入口。申请单经 hip-server /api/mwl 接口写入 mwl_item 排期表（共享 PostgreSQL）；本系统不回写 HIS。',
    },
    {
      id: 'server',
      kind: 'service',
      label: '影像服务器',
      pos: { x: 480, y: 0 },
      desc: 'dicom-server：同一端口同时服务三种 DICOM 服务——C-FIND SCP（WorkList 排期查询应答）、C-STORE SCP（影像接收落盘）、C-ECHO（连接检测）。申请单数据只读共享 mwl_item 表；点击节点可查看协议栈内部实现的关键代码（排期查询 → identifier 编码 → 双层路由 → 校验落盘）。',
      slices: [
        {
          title: '排期查询',
          source: 'dicom-server/pkg/mwl/mwl.go',
          lines: '81-127',
          lang: 'go',
          code: `// ScheduledItems 查询 [dateFrom, dateTo] 内的 SCHEDULED 排期。
// stationAE 非空时返回"指定该设备 + 未指定设备（公共）"两类；
// modality 属投影摄影族（DR/DX/CR）时三者互认（大量 DR 设备自称 DX/CR），
// 其余模态精确过滤；查询失败返回错误（SCP 回 0 条 + 失败状态）。
func (p *PGProvider) ScheduledItems(ctx context.Context, dateFrom, dateTo, stationAE, modality string) ([]Item, error) {
	if dateFrom == "" {
		dateFrom = time.Now().Format("20060102")
	}
	if dateTo == "" {
		dateTo = dateFrom
	}
	where := "WHERE status = 'SCHEDULED' AND scheduled_date >= $1 AND scheduled_date <= $2"
	args := []any{dateFrom, dateTo}
	if stationAE != "" {
		where += fmt.Sprintf(" AND (station_ae = $%d OR station_ae = '' OR station_ae IS NULL)", len(args)+1)
		args = append(args, stationAE)
	}
	if modalities := modalityMatch(modality); len(modalities) > 0 {
		ph := make([]string, len(modalities))
		for i, m := range modalities {
			args = append(args, m)
			ph[i] = fmt.Sprintf("$%d", len(args))
		}
		where += " AND modality IN (" + strings.Join(ph, ",") + ")"
	}
	q := \`SELECT id, patient_id, patient_name, COALESCE(birth_date,''), COALESCE(sex,''),
		COALESCE(accession_number,''), modality, COALESCE(station_ae,''), scheduled_date,
		COALESCE(scheduled_time,''), COALESCE(procedure_description,''),
		COALESCE(performing_physician,''), COALESCE(scheduled_step_id,''),
		COALESCE(complaint,''), COALESCE(diagnosis,'')
		FROM mwl_item \` + where + \` ORDER BY scheduled_time, id LIMIT \` + fmt.Sprint(MaxFindResults)
	rows, err := p.pool.Query(ctx, q, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var out []Item
	for rows.Next() {
		var it Item
		if err := rows.Scan(&it.ID, &it.PatientID, &it.PatientName, &it.BirthDate, &it.Sex,
			&it.AccessionNumber, &it.Modality, &it.StationAE, &it.ScheduledDate,
			&it.ScheduledTime, &it.ProcedureDescription, &it.Physician, &it.SPSID,
			&it.Complaint, &it.Diagnosis); err != nil {
			return nil, err
		}
		out = append(out, it)
	}
	return out, rows.Err()
}`,
          note: 'DR/DX/CR 互认来自真实设备差异：大量投影设备自称 DX/CR，严格按查询模态过滤会漏排期——「不漏」优先于「精确」，真正的检查类型以图像本体为准。',
        },
        {
          title: 'C-FIND 处理',
          source: 'dicom-server/pkg/mwl/mwl.go',
          lines: '141-209（节选）',
          lang: 'go',
          code: `// HandleFind 处理 C-FIND-RQ：解析设备查询条件 → 逐条回 Pending 帧 → Success 收尾。
func HandleFind(ctx *pdata.DIMSEContext, prov Provider) {
	conn := ctx.Conn
	msgID, _ := ctx.CommandSet[constspec.MessageID]
	sopClassIf, _ := ctx.CommandSet[constspec.AffectedSOPClass]
	msgIDBytes, _ := msgID.([]byte)
	sopClass, _ := sopClassIf.([]byte)

	if prov == nil {
		logger.Warning("MWL C-FIND: provider 未配置（MWL.db_dsn 未设置），返回空结果 from=%s", conn.RemoteAddr())
		sendFinal(conn, ctx.CtxID, msgIDBytes, sopClass, constspec.StatusSuccess)
		return
	}

	ts := conn.GetTransferSyntax(ctx.CtxID)
	if ts == "" {
		ts = constspec.TransferSyntaxImplicitVRLittleEndian
	}
	ds := pdata.ParseDataSet(ctx.DataSet, ts)
	charset := pdata.ExtractString(ds[constspec.TagSpecificCharacterSet])
	getStr := func(tag uint32) string {
		return pdata.ExtractStringWithCharset(ds[tag], charset)
	}
	// 线上排障：完整记录协商结果与设备原始查询标识（应用层抓包——设备侧不可抓包时的依据）
	logger.Info("MWL C-FIND 协商: sopClass=%s transferSyntax=%s dataSetBytes=%d from=%s",
		sopClassHex(sopClass), ts, len(ctx.DataSet), conn.RemoteAddr())

	// 查询键：日期/设备/模态/患者号/检查号；PN 支持通配（含 * 视为不过滤）
	dateFrom, dateTo := normalizeDateRange(getStr(constspec.TagScheduledProcedureStepStartDate))
	stationAE := strings.ToUpper(getStr(constspec.TagScheduledStationAETitle))
	modality := strings.ToUpper(getStr(constspec.TagModality))
	patientID := getStr(constspec.TagPatientID)
	accession := getStr(constspec.TagAccessionNumber)
	patientName := getStr(constspec.TagPatientName)

	items, err := prov.ScheduledItems(context.Background(), dateFrom, dateTo, stationAE, modality)
	if err != nil {
		logger.Warning("MWL C-FIND: 查询失败 err=%v from=%s", err, conn.RemoteAddr())
		sendFinal(conn, ctx.CtxID, msgIDBytes, sopClass, constspec.StatusOperationFailure)
		return
	}

	matched := 0
	for _, it := range items {
		if patientID != "" && !strings.Contains(strings.ToUpper(it.PatientID), strings.ToUpper(patientID)) &&
			strings.ToUpper(it.PatientID) != strings.ToUpper(patientID) {
			continue
		}
		if accession != "" && it.AccessionNumber != accession {
			continue
		}
		if patientName != "" && !strings.Contains(patientName, "*") && it.PatientName != patientName {
			continue
		}
		sendPending(conn, ctx.CtxID, msgIDBytes, sopClass, it)
		matched++
		if matched >= MaxFindResults {
			break
		}
	}
	sendFinal(conn, ctx.CtxID, msgIDBytes, sopClass, constspec.StatusSuccess)
}`,
          note: '查询键以设备实际行为为准：日期区间支持 "A-B"/"A-"/"-B"（DICOM 标准允许，大量设备按区间查询）；patientName 含 * 视为不过滤。',
        },
        {
          title: 'identifier 编码',
          source: 'dicom-server/pkg/mwl/mwl.go',
          lines: '260-296（注释改写）',
          lang: 'go',
          code: `// buildItemDataset 一条排期 → MWL identifier 数据集。
// 字段集收敛为实测必发的最小集（含设备映射键）；编码规约：标签升序 +
// 未定义长度 SPS 序列 + 自适应字符集三项与字段无关。SPS 序列定义长度。
func buildItemDataset(it Item, explicit bool) []byte {
	enc := func(s string) []byte {
		// 含中文文本按 GB18030 编码（SpecificCharacterSet 自适应：纯 ASCII 用 ISO_IR 100）
		if containsNonASCII(it.PatientName + it.PatientID + it.ProcedureDescription + it.Physician) {
			if b, err := simplifiedchinese.GB18030.NewEncoder().Bytes([]byte(s)); err == nil {
				return pdata.PadText(string(b), 0x20)
			}
		}
		return pdata.PadText(s, 0x20)
	}
	spsElems := []pdata.DSElem{
		{Tag: constspec.TagScheduledStationAETitle, VR: "AE", Value: pdata.PadText(it.StationAE, 0x20)},
		{Tag: constspec.TagScheduledProcedureStepStartDate, VR: "DA", Value: pdata.PadText(it.ScheduledDate, 0x20)},
		{Tag: constspec.TagScheduledProcedureStepStartTime, VR: "TM", Value: pdata.PadText(it.ScheduledTime, 0x20)},
		{Tag: constspec.TagModality, VR: "CS", Value: pdata.PadText(it.Modality, 0x20)},
		{Tag: constspec.TagScheduledPerformingPhysicianName, VR: "PN", Value: enc(it.Physician)},
		{Tag: constspec.TagScheduledProcedureStepDescription, VR: "LO", Value: enc(it.ProcedureDescription)},
		{Tag: constspec.TagScheduledProcedureStepID, VR: "SH", Value: pdata.PadText(it.SPSID, 0x20)},
		{Tag: constspec.TagScheduledProcedureStepStatus, VR: "CS", Value: pdata.PadText("SCHEDULED", 0x20)},
	}
	// 字段集为最小集，但顺序仍按 PS3.5 §7.2 升序（乱序会被严格固件丢弃）
	sort.Slice(spsElems, func(i, j int) bool { return spsElems[i].Tag < spsElems[j].Tag })
	sps := pdata.EncodeDataSet(spsElems, explicit)
	elems := []pdata.DSElem{
		{Tag: constspec.TagSpecificCharacterSet, VR: "CS", Value: pdata.PadText("GB18030", 0x20)},
		{Tag: constspec.TagStudyDate, VR: "DA", Value: pdata.PadText(it.ScheduledDate, 0x20)},
		{Tag: constspec.TagAccessionNumber, VR: "SH", Value: pdata.PadText(it.AccessionNumber, 0x20)},
		{Tag: constspec.TagPatientName, VR: "PN", Value: enc(it.PatientName)},
		{Tag: constspec.TagPatientID, VR: "LO", Value: pdata.PadText(it.PatientID, 0x20)},
		{Tag: constspec.TagPatientBirthDate, VR: "DA", Value: pdata.PadText(it.BirthDate, 0x20)},
		{Tag: constspec.TagPatientSex, VR: "CS", Value: pdata.PadText(it.Sex, 0x20)},
		// 修复：StudyInstanceUID 曾按日期硬编码，导致同日所有排期共用 UID，
		// 部分厂商设备持首条后其余当重复丢弃；改为「日期根 + 排期 id」保证唯一
		{Tag: constspec.TagStudyInstanceUID, VR: "UI", Value: pdata.PadText(fmt.Sprintf("1.2.826.0.1.998.%s.%d", it.ScheduledDate, it.ID), 0x20)},
		{Tag: constspec.TagScheduledProcedureStepSequence, VR: "SQ", Items: [][]byte{sps}},
	}
	sort.Slice(elems, func(i, j int) bool { return elems[i].Tag < elems[j].Tag })
	return pdata.EncodeDataSetUndefinedSQ(elems, constspec.TagScheduledProcedureStepSequence, explicit)
}`,
          note: '两个真机踩坑：① 严格固件要求标签按 PS3.5 §7.2 升序，乱序直接丢报文；② StudyInstanceUID 按日期硬编码后同日排期共用 UID，部分厂商设备把第二条起当重复丢弃——设备兼容性问题只能在真机上发现。',
        },
        {
          title: 'PDU 层分发',
          source: 'dicom-server/pkg/core/server/server.go',
          lines: '241-281（节选）',
          lang: 'go',
          code: `// handleConnection 单连接主循环：按 PDU 类型分发。
// P-DATA 交给上层处理器；A-ASSOCIATE / A-RELEASE / A-ABORT 由 core 包内部处理。
func (s *Server) handleConnection(c *Connection) {
	defer func() {
		logger.Info("handleConnection: connection closed to=%s", c.RemoteAddr())
		c.Close()
		s.removeConn(c)
		s.wg.Done()
	}()

	for {
		if c.IsClosed() {
			return
		}
		pduType, payload, err := c.ReadPDU()
		if err != nil {
			logger.Info("handleConnection: PDU read error from=%s err=%v", c.RemoteAddr(), err)
			return
		}

		var action constspec.Action
		switch pduType {
		case constspec.P_DATA_TF:
			action = s.pdataHndlr(payload, c)
		case constspec.A_ASSOCIATE_RQ:
			associate.HandleRQ(payload, c)
			action = constspec.KEEP_ALIVE
		case constspec.A_RELEASE_RQ:
			action = release.Handle(payload, c)
		case constspec.A_ABORT:
			action = abort.Handle(payload, c)
		default:
			// Silently ignore unknown/null PDU types (e.g. keep-alive 0x00)
			action = constspec.KEEP_ALIVE
		}

		if action == constspec.CLOSE_CONNECTION {
			return
		}
	}
}`,
        },
        {
          title: 'DIMSE 层分发',
          source: 'dicom-server/pkg/store/handler.go',
          lines: '58-99',
          lang: 'go',
          code: `// pdataHandler 处理 P_DATA_TF（每连接独立 DIMSE 重组状态）
func (m *Module) pdataHandler(payload []byte, conn *server.Connection) constspec.Action {
	state, ok := conn.PDataDIMSEState.(*pdata.PDataState)
	if !ok || state == nil {
		state = &pdata.PDataState{}
		conn.PDataDIMSEState = state
	}

	return pdata.ProcessPDataTF(payload, conn, state, func(ctx *pdata.DIMSEContext) {
		m.dimseHandler(ctx)
	})
}

// dimseHandler DIMSE 层路由：按 CommandField 分发
func (m *Module) dimseHandler(ctx *pdata.DIMSEContext) {
	cmdField := pdata.ParseCommandField(ctx.CommandSet)

	switch cmdField {
	case constspec.DIMSE_C_ECHO_RQ:
		logger.Info("C-ECHO-RQ received from %s", ctx.Conn.RemoteAddr())
		echo.Handle(ctx)

	case constspec.DIMSE_C_STORE_RQ:
		logger.Info("C-STORE-RQ received from=%s dataSet=%d bytes", ctx.Conn.RemoteAddr(), len(ctx.DataSet))
		HandleRequest(ctx.Conn, ctx.CtxID, ctx.CommandSet, ctx.DataSet, m.storagePath)

	case constspec.DIMSE_C_FIND_RQ:
		logger.Info("C-FIND-RQ received from=%s dataSet=%d bytes", ctx.Conn.RemoteAddr(), len(ctx.DataSet))
		mwl.HandleFind(ctx, m.mwlProvider)

	default:
		logger.Warning("Unknown DIMSE command: 0x%04x from %s", cmdField, ctx.Conn.RemoteAddr())
		// Unknown command - send abort
		abortPayload := []byte{constspec.AbortSourceServiceProvider, 0x00, 0x00, 0x00}
		ctx.Conn.WritePDU(constspec.A_ABORT, abortPayload)
	}
}`,
          note: '分层依据协议本身：PDU（关联管理）→ P-DATA 重组（DIMSE 消息可能跨多个 PDU 分片到达）→ DIMSE（命令级路由）。连接另有空闲超时扫描，超时主动发 A-ABORT 回收。',
        },
        {
          title: 'C-STORE 校验',
          source: 'dicom-server/pkg/store/store.go',
          lines: '17-95（节选）',
          lang: 'go',
          code: `// HandleRequest 处理 C-STORE-RQ：校验 → 解析 → 构建落盘路径（落盘见「原子落盘」分片）。
func HandleRequest(conn constspec.Connection, ctxID byte, commandSet map[uint32]interface{}, dataSet []byte, storagePath string) {
	// 传输语法取关联协商结果；未协商则回退隐式 VR Little Endian
	transferSyntax := conn.GetTransferSyntax(ctxID)
	if transferSyntax == "" {
		transferSyntax = constspec.TransferSyntaxImplicitVRLittleEndian
	}

	sopClassUID := pdata.ExtractUID(commandSet[constspec.AffectedSOPClass])
	sopInstanceUID := pdata.ExtractUID(commandSet[constspec.AffectedSOPInstance])

	// SOP Class 支持校验：Storage SCP 只声明支持的类，不支持即回错误状态
	supported := false
	for _, s := range constspec.SupportedStorageSOPClasses {
		if s == sopClassUID {
			supported = true
			break
		}
	}
	if !supported {
		sendStoreRSP(conn, ctxID, commandSet, sopClassUID, sopInstanceUID, constspec.StatusSOPClassNotSupported)
		return
	}
	if sopInstanceUID == "" {
		sendStoreRSP(conn, ctxID, commandSet, sopClassUID, sopInstanceUID, constspec.StatusInvalidSOPInstance)
		return
	}

	// 部分厂商设备把整个 Part-10 文件（前导+0002 组+数据集）作为数据集发送：
	// 路径提取需剥离文件头，且传输语法以文件内声明为准（可能与关联协商不同）。
	parseData, parseTS := dataSet, transferSyntax
	if hasFilePreamble(dataSet) {
		if dsPart, tsFromMeta, ok := splitPart10(dataSet); ok {
			parseData = dsPart
			if tsFromMeta != "" {
				parseTS = tsFromMeta
			}
		}
	}
	ds := pdata.ParseDataSet(parseData, parseTS)

	// 落盘路径：存储根/检查日期/患者名/SOPInstanceUID.dcm（患者名按字符集解码 + 路径消毒）
	charset := pdata.ExtractString(ds[constspec.TagSpecificCharacterSet])
	rawPatientName, _ := ds[constspec.TagPatientName].([]byte)
	studyDateRaw := pdata.ExtractString(ds[constspec.TagStudyDate])
	dsSOPInstanceUID := pdata.ExtractUID(ds[constspec.TagSOPInstanceUID])
	if dsSOPInstanceUID == "" {
		dsSOPInstanceUID = sopInstanceUID
	}

	studyDate := formatStudyDate(studyDateRaw)
	patientName := pdata.DecodeTextBytes(rawPatientName, charset)
	patientName = sanitizePath(patientName)
	if patientName == "" {
		patientName = "UNKNOWN"
	}

	dirPath := filepath.Join(storagePath, studyDate, patientName)
	filePath := filepath.Join(dirPath, dsSOPInstanceUID+".dcm")

	if err := os.MkdirAll(dirPath, 0755); err != nil {
		sendStoreRSP(conn, ctxID, commandSet, sopClassUID, sopInstanceUID, constspec.StatusStorageFailure)
		return
	}
	// …… 补文件头与原子写盘见「原子落盘」分片
}`,
        },
        {
          title: '原子落盘',
          source: 'dicom-server/pkg/store/store.go',
          lines: '84-124（节选）',
          lang: 'go',
          code: `	// 写文件：标准发送方只传裸数据集（无 Part-10 文件头），需补文件头才能被
	// DICOM 浏览器识别（实测：FTP 参考文件去掉 346 字节文件头 == 接收到的数据集）；
	// 部分厂商设备直接把整个文件（前导+0002 组+数据集）作为数据集发送，此时原样写回。
	fileBytes := dataSet
	if !hasFilePreamble(dataSet) {
		fileBytes = append(buildFileMeta(sopClassUID, sopInstanceUID, transferSyntax), dataSet...)
	}

	// 写文件（原子）：先写同目录临时文件再 rename，避免 AppServer（读共享目录转码/下载）
	// 在写入过程中读到半个文件；同目录 rename 在 POSIX 与 Windows 上都是原子替换。
	tmpPath := filePath + ".tmp"
	if err := os.WriteFile(tmpPath, fileBytes, 0644); err != nil {
		sendStoreRSP(conn, ctxID, commandSet, sopClassUID, sopInstanceUID, constspec.StatusStorageFailure)
		return
	}
	if err := os.Rename(tmpPath, filePath); err != nil {
		_ = os.Remove(tmpPath)
		sendStoreRSP(conn, ctxID, commandSet, sopClassUID, sopInstanceUID, constspec.StatusStorageFailure)
		return
	}

	// Send success response
	sendStoreRSP(conn, ctxID, commandSet, sopClassUID, sopInstanceUID, constspec.StatusSuccess)`,
          note: '兼容两类发送方：标准设备发裸数据集（补 Part-10 头），部分厂商设备直发整文件（hasFilePreamble 识别后原样写回，文件内 0002 组声明的传输语法优先于关联协商结果）。',
        },
      ],
    },
    {
      id: 'dr',
      kind: 'external',
      label: 'DR 设备',
      pos: { x: 960, y: 0 },
      desc: '拍摄设备：登记时主动 C-FIND 查当日排期（WorkList 自动进设备，登记站免手输患者信息）→ 拍摄 → 以 Storage SCU 身份 C-STORE 回传影像。',
    },
    {
      id: 'client',
      kind: 'external',
      label: '工作站浏览',
      pos: { x: 480, y: 300 },
      desc: 'AppServer 读共享存储目录转码 / 下载，经 HTTP 提供工作站（hip-client）影像浏览——C-STORE 的原子落盘正是为这个消费方设计的。',
    },
  ],
  edges: [
    { from: 'his', to: 'server', label: 'HTTP · 申请单', side: 'up' },
    { from: 'server', to: 'dr', label: 'C-FIND · WorkList', side: 'up' },
    { from: 'dr', to: 'server', label: 'C-STORE · 回传', side: 'down' },
    { from: 'server', to: 'client', label: 'HTTP · 浏览', side: 'v' },
  ],
  // 客户端预览：hip-client（Tauri）影像工作站 → 已移植为可交互 Web demo（components/works/PacsPreview.tsx）
  clientPreview: {
    title: 'hip-client · 影像工作站（Web Demo）',
    desc: '「工作站浏览」对应的客户端影像工作台：Worklist 发送、排期管理、报告列表 / 影像诊断（检查信息 + 关联影像 + 模板 + 状态流转 + 打印报告）/ 审核列表、打印模板与 DICOM 阅片器；阅片器内含 AI 辅助（选片 → 所见 / 病灶 / 相似病例）。服务端没有可视界面，客户端才是可预览的部分。',
    status: 'demo',
    plan: '演示数据 · Mock：界面按 hip-client 临床模式逐屏复刻，所有操作只写本页状态，不连院内服务；影像为 SVG 示意片，患者、报告与机构均为编造样例。',
  },
}
