// 能力摘要带 + 技能矩阵（蓝图 01.2 区块 2/3 与 01.5）
// 原则：矩阵里每一项都要能在四个项目中找到出处，不写没有项目支撑的名词。
export default function Skills() {
  return (
    <section className="block" id="skills">
      <div className="container">
        <h2>能力与技能</h2>
        <div className="band">
          <div className="band-item">
            组件库建设<span>Litefy UI · litefy.top</span>
          </div>
          <div className="band-item">
            内网运维平台<span>ops-web · SNMP 监控</span>
          </div>
          <div className="band-item">
            医疗系统集成<span>HL7 · DICOM · HIS</span>
          </div>
          <div className="band-item">
            桌面端交付<span>Tauri（共享客户端底座）</span>
          </div>
        </div>
        <div className="skills-grid">
          <div className="skill-group">
            <h4>前端</h4>
            <ul>
              <li>React / TypeScript</li>
              <li>Three.js · R3F（本站展厅）</li>
              <li>组件库工程化（Litefy UI）</li>
              <li>SVG 自绘组件（端口面板）</li>
            </ul>
          </div>
          <div className="skill-group">
            <h4>桌面端</h4>
            <ul>
              <li>Tauri（LIS / PACS 客户端）</li>
              <li>共享客户端底座</li>
            </ul>
          </div>
          <div className="skill-group">
            <h4>后端</h4>
            <ul>
              <li>Go（SNMP 采集器 · gosnmp）</li>
              <li>医疗业务服务（HL7 / DICOM）</li>
            </ul>
          </div>
          <div className="skill-group">
            <h4>医疗协议</h4>
            <ul>
              <li>HL7 v2（ORU^R01 等）</li>
              <li>DICOM（MWL / C-STORE）</li>
              <li>商用 HIS 对接</li>
            </ul>
          </div>
          <div className="skill-group">
            <h4>运维</h4>
            <ul>
              <li>SNMPv3 多厂商网络监控</li>
              <li>内网应用发布</li>
              <li>运维文档体系</li>
            </ul>
          </div>
        </div>
      </div>
    </section>
  )
}
