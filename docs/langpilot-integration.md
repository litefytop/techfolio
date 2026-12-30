# LangPilot 上线 Techfolio 备忘录（未发布）

> 状态：仅先放静态清单，不在作品集页面展示、不提交、不推送。
> 原因：Techfolio 已绑定 GitHub + Cloudflare，推送即上线；且当前工作区已有大量未提交改动，等 App 打磨完成后一起发布。

## 已完成（本地未提交）

- [x] `public/langpilot/models.json`：LangPilot 三个模型的下载地址清单（SenseVoice、Qwen3-1.7B、Qwen3-0.6B），与 `LangPilot/app/src/main/java/com/langpilot/app/data/ModelCatalog.kt` 保持一致。
  - 部署后的地址：`https://<作品集域名>/langpilot/models.json`
  - 字段：`id / component / title / shortName / sizeBytes / sha256 / targetDir / fileName / urls`
  - 只允许改 `urls`；`sizeBytes`、`sha256` 必须保持与 App 一致。
  - `urls[0]` 为国内优先（hf-mirror），`urls[1]` 为回退（HuggingFace）。

## 待办（App 打磨完成后）

### 1. LangPilot App 端
- [ ] `ModelCatalog` 支持拉取远端 `models.json`：启动/进入模型管理时请求，超时或失败回退 APK 内置地址；仅 HTTPS；只对已知 `id` 覆盖 `urls`，并校验 `sizeBytes`、`sha256`。
- [ ] 模型管理页加「刷新清单」或至少静默刷新。
- [ ] 发布签名 Release APK（当前仅 Debug 包）。
- [ ] 回归语音输入 → 本地模型对话链路。

### 2. GitHub Actions 死链巡检
- [ ] 新增 workflow：每天定时 + `workflow_dispatch`，拉取线上 `models.json`，对每个 `urls` 用 Range `bytes=0-1023` 实测（`curl -L` 跟随 302），检查 HTTP 206/200 与 `Content-Range` 总字节数等于 `sizeBytes`；重试 3 次；任一失败 `exit 1`。
- [ ] 可选：失败时自动创建 Issue，避免漏邮件。

### 3. Techfolio 展示
- [ ] `content/projects.ts` 增加 LangPilot 作品卡（或新增「应用作品」分组）。
- [ ] 新增作品页 `app/langpilot/page.tsx`（使用 Litefy UI）：产品定位、双语对话截图、功能说明、M3/M4 进展、更新日志、隐私说明。
- [ ] 下载按钮先于页面上线：APK 约 58MB，不放 Techfolio 仓库 / Cloudflare Pages（单文件 25MiB 限制），改放 Cloudflare R2 或 GitHub Releases，页面链接过去。
- [ ] 是否把 LangPilot 加进 3D 沙盘：可选。现有医院项目因脱敏用沙盘重写；LangPilot 是可下载 App，优先做普通作品页 + 首页卡片即可，不必强塞进 `/studio`。
- [ ] 发布前检查 `npm run build` 通过，再统一提交推送。

### 4. 发布时一起提交
- `public/langpilot/models.json`
- `docs/langpilot-integration.md`
- 作品页/作品数据改动
- `.github/workflows/check-langpilot-links.yml`（新建）

## 域名规划（已决定）

- `mytechfolio.cn`：作品集主站（唯一持续续费域名）
- `litefy.top`：UI 库独立站（求职核心作品，先保留）
- LangPilot：`mytechfolio.cn/langpilot/`，不再买新域名
- APK / 大文件：对象存储或 GitHub Releases，不进 Techfolio 仓库