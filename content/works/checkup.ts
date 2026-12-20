// 体检中心（公卫年度体检数据聚合）后端流程数据（蓝图 docs/works-data-blueprint.md）
// 摘录自 hip-server/AppServer（私有仓库），已脱敏改写：村居数量与名称泛化、无内网地址与账号。
// 主链路按系统角色（节点 = 系统，边 = 数据交互路径）：
// 商用 HIS --客户端中转--> AppServer 体检域 <--共享 PG 直读/人工匹配-- LIS 采集服务（自研）；
// AppServer --HTTP 联查/打印--> hip-client 体检工作站。
// HIS 登录依赖浏览器端加密库、服务端无法直连——居民档案与体检明细由客户端拉取后中转同步；
// LIS 检验报告由 lis-service 写入共享 PostgreSQL，体检域直读并人工匹配患者。

import type { WorkFlow } from './types'

export const CHECKUP_FLOW: WorkFlow = {
  projectId: 'checkup',
  title: '体检中心 · 公卫体检数据聚合',
  summary:
    '公卫年度体检的数据聚合平台：外购商用 HIS 的居民个人信息与体检明细由客户端中转同步（HIS 登录依赖浏览器端加密库，服务端无法直连——客户端拉取后 POST 落库，覆盖式 upsert 以 HIS 为准）；自研 LIS 采集的检验报告写入共享 PostgreSQL，由体检域直读并人工匹配患者（姓名 + 出生日期 + 性别三件套检索键）；体检记录联查 JOIN 居民档案并附带检验报告键，供工作站联查与报告打印。所有查询统一走自研 DSL：字段白名单 + 操作符封闭 + 全参数绑定，杜绝 SQL 注入。',
  stack: ['Go', '共享 PG 直读', '客户端中转同步', '人工匹配三件套', '查询 DSL（白名单+参数化）', '覆盖式 upsert', '差集/排号'],
  nodes: [
    {
      id: 'his',
      kind: 'external',
      label: '商用 HIS',
      pos: { x: 0, y: 0 },
      desc: '外购商用 HIS：居民个人信息与体检明细的源头。登录依赖浏览器端加密库，服务端无法直连——数据由客户端（hip-client 已实现 HIS 会话）拉取后经 HTTP 中转落库。',
    },
    {
      id: 'svc',
      kind: 'service',
      label: 'AppServer · 体检域',
      pos: { x: 480, y: 0 },
      desc: '体检数据聚合中枢：居民档案 upsert（白名单字段）、体检明细覆盖式同步（定量白名单 + 检查所见，其余丢弃）、检验报告直读与人工匹配、体检记录联查（JOIN 居民档案）。查询统一经自研 DSL（字段白名单 + 参数绑定）。点击节点可查看各环节关键代码。',
      slices: [
        {
          title: '体检记录 upsert',
          source: 'AppServer/internal/api/exam.go',
          lines: '24-41（节选）',
          lang: 'go',
          code: `// examSave POST /api/exam/save 体检记录 upsert（按 phr_id + 年度区间判存，year 缺省当年）。
func (h *Handler) examSave(w http.ResponseWriter, r *http.Request) {
	var in model.ExamRecordInput
	if !decodeBody(w, r, &in, false) {
		return
	}
	if in.PhrID == "" {
		fail(w, http.StatusBadRequest, "缺少phr_id参数")
		return
	}
	if err := h.Store.UpsertExamRecord(r.Context(), in); err != nil {
		h.Log.Error("保存体检记录失败", "phr_id", in.PhrID, "err", err)
		fail(w, http.StatusBadRequest, err.Error())
		return
	}
	okMsg(w, map[string]any{"message": "体检记录保存成功", "phr_id": in.PhrID})
}`,
          note: 'upsert 判存键 = phr_id + 年度区间：同一年度重复保存不会产生重复记录，HIS 数据重推天然幂等。',
        },
        {
          title: '体检明细同步',
          source: 'AppServer/internal/api/exam_ext.go',
          lines: '13-34（节选）',
          lang: 'go',
          code: `// examDetailSyncReq POST /api/exam/detail/sync 请求体。
type examDetailSyncReq struct {
	Items []model.ExamDetail \`json:"items"\`
}

// POST /api/exam/detail/sync 批量同步体检明细。
func (h *Handler) examDetailSync(w http.ResponseWriter, r *http.Request) {
	var req examDetailSyncReq
	if !decodeBody(w, r, &req, false) {
		return
	}
	if len(req.Items) == 0 {
		fail(w, http.StatusBadRequest, "items 必须为非空数组")
		return
	}
	okN, failed, err := h.Store.BatchUpsertExamDetails(r.Context(), req.Items)
	if err != nil {
		h.Log.Error("同步体检明细失败", "err", err)
		fail(w, http.StatusInternalServerError, "同步失败")
		return
	}
	// 响应附 dropped 数：定量白名单 + 检查所见之外的服务端策略丢弃，不计成功也不计失败
	batchResultDropped(w, okN, failed, len(req.Items)-okN-len(failed))
}`,
          note: '同步语义：覆盖式 upsert（HIS 最新为准）；落库策略 = 定量白名单 + 检查所见，其余描述丢弃——丢弃项在响应里单独计数（dropped），同步对账一目了然。',
        },
        {
          title: '检验报告直读',
          source: 'AppServer/internal/api/lis.go',
          lines: '32-42（节选）',
          lang: 'go',
          code: `// lisQuery POST /api/lis/query 多条件分页查报告。
func (h *Handler) lisQuery(w http.ResponseWriter, r *http.Request) {
	q, ok := h.decodeQuery(w, r)
	if !ok {
		return
	}
	// 直读共享 PostgreSQL：检验报告表由 lis-service 写入，体检域只读
	data, total, err := h.Store.QueryReports(r.Context(), q)
	if dslFail(w, err) {
		return
	}
	okData(w, total, data)
}`,
          note: 'AppServer 与 lis-service 共享同一 PostgreSQL 实例：采集服务负责写入（幂等 report_key），体检域直读——服务间不经 HTTP，一份数据一个真相源。',
        },
        {
          title: '人工匹配三件套',
          source: 'AppServer/internal/api/lis.go',
          lines: '11-30 / 106-137（节选）',
          lang: 'go',
          code: `// matchRequired 校验匹配三件套：姓名+出生日期+性别是体检关联与
// DR 阅片上下文（近一周检验异常）的检索键——匹配时强制补全，保证后续一定查得到。
func matchRequired(body map[string]any) error {
	name, _ := body["patient_name"].(string)
	if strings.TrimSpace(name) == "" {
		return errors.New("匹配必须提供 patient_name（取自居民档案）")
	}
	if dob, ok := body["date_of_birth"].(float64); !ok || dob <= 0 {
		return errors.New("匹配必须提供 date_of_birth（14 位整数，与居民档案一致）")
	}
	switch sex, _ := body["sex"].(string); sex {
	case "M", "F", "O":
	default:
		return errors.New("匹配必须提供 sex（M/F/O）")
	}
	return nil
}

// lisMatch POST /api/lis/match 人工匹配患者：补录患者字段并置 matched='1'。
func (h *Handler) lisMatch(w http.ResponseWriter, r *http.Request) {
	// …… report_key 校验 + matchRequired(body) 校验
	delete(body, "report_key")
	found, err := h.Store.MatchReport(r.Context(), key, body)
	if err != nil {
		h.Log.Error("匹配患者失败", "key", key, "err", err)
		fail(w, http.StatusInternalServerError, "更新失败")
		return
	}
	if !found {
		fail(w, http.StatusNotFound, "未找到指定报告")
		return
	}
	h.Log.Info("匹配患者", "report_key", key)
	okMsg(w, map[string]any{"message": "患者信息更新成功"})
}`,
          note: '检验设备不回传可靠的患者身份，采集入库的报告初始 matched=\'0\'；由检验医生在工作站人工匹配（三件套取自居民档案）后置 \'1\'——匹配键在录入时强制校验，保证下游体检关联与 DR 阅片上下文一定查得到。',
        },
        {
          title: 'DSL 查询白名单',
          source: 'AppServer/internal/dsl/dsl.go',
          lines: '57-113（节选）',
          lang: 'go',
          code: `// Build 把查询请求翻译为参数化 WHERE（所有查询的唯一入口）。
// 实现必须全部执行校验规则：字段白名单（禁止客户端字符串直拼 SQL）、
// 操作符封闭、值一律参数绑定、or/and 嵌套深度 ≤ 5、分页参数非法 → 400。
func Build(t Table, q *Query) (*Result, error) {
	qq := q
	if qq == nil {
		qq = &Query{}
	}
	res := &Result{Limit: -1, Offset: 0}

	// 分页：page ≥ 1（缺省 1），page_size 缺省 100，-1 取全部，其余非法
	page := qq.Page
	if page == 0 {
		page = 1
	}
	if page < 1 {
		return nil, invalid("page 必须为正整数，得到 %d", qq.Page)
	}
	// …… page_size 校验与 LIMIT/OFFSET 计算

	// 条件：字典 → 参数化 WHERE（buildConds 递归，默认 AND，or/and 嵌套）
	if len(qq.Conditions) > 0 {
		w, args, err := buildConds(t, qq.Conditions, 1)
		if err != nil {
			return nil, err
		}
		res.Where, res.Args = w, args
	}

	// 排序：sort_by 必须在白名单内；sort_order 仅 ASC/DESC（缺省 DESC）
	if sb := strings.TrimSpace(qq.SortBy); sb != "" {
		col, ok := t.Columns[sb]
		if !ok {
			return nil, invalid("未知排序字段 %q", sb)
		}
		// …… ASC/DESC 校验
		res.OrderBy = col + " " + order + " NULLS LAST" // PG 的 DESC 默认 NULL 优先，统一空值排最后
	}
	return res, nil
}`,
          note: 'DSL 只是「字典 → 参数化 WHERE」的解释器：字段白名单 + 操作符封闭 + 全参数绑定三道闸，客户端传来的任何键名都不会拼进 SQL——前端可视化筛选器的自由度和 SQL 注入防护同时拿到。',
        },
        {
          title: '体检联查 JOIN',
          source: 'AppServer/internal/api/exam.go',
          lines: '61-93（节选）',
          lang: 'go',
          code: `// examQueryReq 联查请求：DSL 字段 + year。
type examQueryReq struct {
	Conditions map[string]any \`json:"conditions"\`
	SortBy     string         \`json:"sort_by"\`
	SortOrder  string         \`json:"sort_order"\`
	Page       int            \`json:"page"\`
	PageSize   int            \`json:"page_size"\`
	Year       int            \`json:"year"\`
}

// examQuery POST /api/exam/query 体检记录联查（JOIN resident，附 report_keys）。
func (h *Handler) examQuery(w http.ResponseWriter, r *http.Request) {
	var req examQueryReq
	if !decodeBody(w, r, &req, true) {
		return
	}
	q := dslFrom(&req)
	data, total, err := h.Store.QueryExams(r.Context(), q, req.Year)
	if dslFail(w, err) {
		return
	}
	if data == nil {
		data = []model.ExamView{}
	}
	okData(w, total, data)
}`,
          note: '联查视图 ExamView = 体检记录 JOIN 居民档案 + 关联的检验报告键列表——工作站一屏拿到体检明细与检验结论，报告打印的数据源就是它。',
        },
        {
          title: '未体检差集',
          source: 'AppServer/internal/api/exam.go',
          lines: '94-119（节选）',
          lang: 'go',
          code: `// examNotChecked POST /api/exam/not_checked 某年未体检居民（差集；year 缺省当年）。
func (h *Handler) examNotChecked(w http.ResponseWriter, r *http.Request) {
	var req examQueryReq
	if !decodeBody(w, r, &req, true) {
		return
	}
	year := req.Year
	if year <= 0 {
		year = util.CurrentYear()
	}
	q := dslFrom(&req)
	data, total, err := h.Store.NotCheckedResidents(r.Context(), q, year)
	if dslFail(w, err) {
		return
	}
	okData(w, total, data)
}`,
          note: '差集查询 = 档案全集 − 当年已体检集合：公卫催检名单的直接来源；DSL 条件同样生效（可按村居/人群再过滤）。',
        },
      ],
    },
    {
      id: 'lis',
      kind: 'external',
      label: 'LIS 采集服务（自研）',
      pos: { x: 960, y: 0 },
      desc: '另一个作品（见检验科房间）：HL7 采集入库的检验报告落在共享 PostgreSQL（幂等 report_key），体检域直读；matched=\'0\' 的报告由检验医生人工匹配后参与体检关联。',
    },
    {
      id: 'client',
      kind: 'external',
      label: '体检工作站（hip-client）',
      pos: { x: 480, y: 300 },
      desc: '自研 Tauri 桌面客户端（hip-client）的体检模块：HIS 数据中转的执行者（拉取档案/明细后回传同步）、检验报告人工匹配的操作界面、体检记录联查与报告打印。前端代码分片（ts/tsx）后续挂在本节点。',
    },
  ],
  edges: [
    { from: 'his', to: 'svc', label: '客户端中转 · 档案/明细', side: 'up' },
    { from: 'lis', to: 'svc', label: '共享 PG · 直读匹配', side: 'up' },
    { from: 'svc', to: 'client', label: 'HTTP · 联查 / 打印', side: 'v' },
  ],
  // 客户端预览：hip-client（Tauri）公卫体检工作站 → 已移植为可交互 Web demo（components/works/CheckupPreview.tsx）
  clientPreview: {
    title: 'hip-client · 公卫体检工作站（Web Demo）',
    desc: '体检数据的操作界面（公卫模式）：通知登记（HIS 未体检名单按村 / 按身份证同步 + 勾选登记当天日期）、关联报告（选 HIS 体检报告回写体检编码 / 取消登记）、打印报告（整册 A4 预览：封面 / 医院介绍 / 健康体检表 / 检验报告 / 彩超·心电图 / 体检总结 / 健康教育尾页，支持手写与 AI 生成总结，打印累加计数）、体检历史与统计报表（体检趋势 / 结构分析 / AI 年度分析）。服务端无界面可预览，预览归客户端。',
    status: 'demo',
    plan: '演示数据 · Mock：界面按 hip-client 公卫模式逐屏复刻，所有操作只写本页状态，不连院内服务；居民、身份证号、报告与机构均为编造样例。',
  },
}
