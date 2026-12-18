---
title: "静态文档站 AEO与SEO"
slug: "jing-tai-wen-dang-zhan-aeo-yu-seo"
date: 2026-06-21
updated: 2026-06-23
category: "开发日志"
section: "开发日志"
source: "https://zcnbjk09hu9v.feishu.cn/wiki/FQZFwcX1kiaWOhkuPYsc52mYnsg"
source_token: "S72ZdyRqOoDrJ4xJJ7jcaJ67nCd"
order: 0
description: "1. 传统SEO目标：解决官网上线后Bing搜索引擎无法收录、检索不到站点的问题，打通完整爬虫抓取链路；"
---
<title>静态文档站 AEO与SEO</title>

# G - Goal 目标

1. **传统SEO目标**：解决官网上线后Bing搜索引擎无法收录、检索不到站点的问题，打通完整爬虫抓取链路；
2. **AEO（生成式引擎优化）目标**：遵循Agentic Web全套行业规范，适配GPTBot、Claude等AI爬虫，提升大模型检索曝光权重；
3. **标准化规范目标**：补齐RFC 8288 Agent发现Link响应头、RFC9309 robots爬虫规则、Sitemap站点地图、DNS-AID AI域名发现等机器可读标准，通过`isitagentready.com`站点AI适配检测；
4. **技术约束前提**：站点为Fumadocs+React Router SSG纯静态文档站，基于Cloudflare Pages托管，无后端计算服务器、无登录鉴权、无对外业务API，仅依靠静态文件+CDN原生能力完成优化。

## R - Result 结果

### 已落地完成项（解决核心扣分/收录障碍）

1. 基础爬虫SEO/AEO底层配置

- 修复文件路径命名错误，在项目`public`目录部署合规`robots.txt`，写入RFC9309 Content-Signal AI内容权限声明，分UA单独放行Bingbot、GPTBot、Claude-Web等爬虫，文件内挂载`sitemap.xml`地址，线上访问稳定返回200 text/plain；
- 改造SSG构建流程，自动生成全站标准`sitemap.xml`，文件提交至Bing站长后台，用于搜索引擎批量抓取收录页面；
- 根目录部署行业通用`llms.txt`，汇总全站所有文档MD访问路径，为LLM提供轻量化导航索引；
- 最初尝试在vite.config中配置`server.headers`注入Link头部，线上部署后不生效；最终采用Cloudflare Pages标准`_headers`静态配置文件，在dist产物根目录写入全局合并式Link响应头，全局生效，补齐RFC8288智能体发现链路；检测工具识别到`api-catalog`、`service-doc`两类合规Link关联标识，消除“No Link headers found”扣分项，配置跟随代码版本管理，每次部署自动生效。

1. DNS层AI发现配套配置

- 域名DNS新增DNS-AID标准`_index._agents`、`_a2a._agents` HTTPS解析记录，开启Cloudflare DNSSEC，同步在域名注册商后台录入完整DS签名记录；当前检测未完全通过仅为全球DNS缓存传播延迟，DNS配置逻辑完整无缺失。

1. 天然AI友好内容底座

全站每篇文档提供独立`.md`静态路由，AI爬虫可直接读取无样式干扰的纯Markdown原文，无需开发边缘协商逻辑兜底内容读取需求。

### 未落地、主动搁置项（匹配站点业务现状，无实际业务收益）

1. `.well-known`接口/鉴权类规范：`api-catalog`、MCP服务卡片、OAuth/OIDC全套配置、agent-skills技能索引（站点无后端接口、无可被AI调用工具、无用户登录鉴权系统，空配置仅能应付检测，无法产生实际AI交互收益）；
2. 高开发成本边缘能力：Markdown动态内容协商（依靠`Accept: text/markdown`区分HTML/MD返回，免费Cloudflare无原生开关，需独立开发Worker，现有独立MD路由可完全替代该规范作用）；
3. 前端WebMCP交互API：文档站无面向AI开放的页面操作工具，实现后无额外流量增益，放弃开发。

### 当前遗留差距

DNS-AID检测项暂未校验通过（配置完整，等待DNS全球缓存同步）；`isitagentready`仍存在动态MD协商、API/鉴权相关扣分项，均属于非刚需优化项，不影响基础SEO与核心AEO曝光。

## A - Analysis 原因分析

### 一、前期踩坑核心根源

1. 混淆开发环境与线上静态部署环境能力边界

初期尝试在`vite.config.ts`配置`server.headers`实现响应头注入，后意识到该配置仅本地`vite dev`开发服务器生效，SSG打包输出纯静态文件不会携带头部配置，线上CDN无法读取；

1. 不熟悉Cloudflare Pages静态配置标准

不清楚Pages平台支持`_headers`静态文件统一管理响应头，初期备选方案为后台Transform可视化规则；对比两套Pages可用方案后选定`_headers`文件落地；

1. SSG静态产物目录规范认知不足

`robots.txt`最初因存放目录错误出现404，明确`public`目录为静态资源输出根目录，所有根级元文件统一存放此处；

1. 对AEO规范适用场景缺乏分层判断

最初计划补齐全部`.well-known`系列AI协议，未区分「通用文档站通用规范」与「带后端/鉴权业务专属规范」，产生大量无落地价值的冗余规划。

### 二、为 Pages 项目添加 Link 响应头 方案选型取舍逻辑

存在两套可实现RFC8288 Link响应头的方案：Cloudflare后台转换规则、dist目录静态`_headers`文件

1. 方案1：dist目录新增`_headers`静态文件（最终选用）

   - 优势：配置纳入项目代码仓库，版本可追溯；打包产物自带头部规则，每次wrangler部署自动生效，多环境统一标准；支持全局路径匹配，单条Header合并多个关联链接，完全匹配RFC8288格式；多人协作无后台配置不一致问题。
   - 操作：在dist根目录创建`_headers`写入全局Link规则，构建输出后随静态资源一同上传Pages。
2. 方案2：Cloudflare控制台创建转换规则（舍弃）

   - 短板：配置保存在云端后台，不跟随代码；项目重新部署、更换设备操作时无需重复配置；团队协作容易出现配置遗漏、规则冲突；调整Header必须手动登录后台修改，自动化部署流程无法管控。

### 三、SEO与AEO赛道分层拆解

1. 能力重叠区：robots、sitemap、标准化HTTP响应头，同时解决传统网页搜索引擎收录、AI大模型爬虫抓取两大需求，属于必做基础；
2. AEO专属能力：llms.txt、DNS-AID、`.well-known`机器可读元文件，仅作用于生成式AI检索，对Bing网页关键词排名无加权效果；
3. 长期业务价值：用户直接使用AI问答工具检索技术文档的占比持续提升，AEO会成长为和SEO并行的核心流量渠道，提前标准化站点机器可读配置，可抢占AI内容引用优先级。

### 四、静态站点能力边界总结

仅纯静态文件只能交付固定内容与静态配置；任何依赖运行时请求头、动态路由分支切换返回内容的逻辑，必须依赖Cloudflare Worker边缘计算，免费CDN无原生支持能力。

## I - Insight 经验沉淀与后续行动

### 一、可复用标准化经验

1. SSG + Cloudflare Pages 项目SEO/AEO流水线模板

固定落地流程：`public`目录存放robots/llms.txt根级静态元文件 → dist产物根目录添加`_headers`统一管理全局响应头 → Vite构建脚本自动生成sitemap → wrangler pages部署；彻底规避开发环境配置无法线上生效的问题。

1. Cloudflare Pages响应头最佳实践

长期维护开源静态站点优先使用`_headers`静态文件托管全局头部规则，配置跟随代码版本管理；仅临时一次性头部修改，才使用后台Transform规则。

1. AEO规范分层落地判断标准

落地前划分三类规范，按需实现，避免无效开发：

    \- 通用基础（必做）：robots、sitemap、llms.txt、RFC8288 Link响应头；

    \- DNS零代码配置（可选低成本）：DNS-AID、DNSSEC解析配置；

    \- 后端/交互业务专属（无对应功能直接放弃）：API目录、OAuth鉴权、MCP、动态MD内容协商、WebMCP。

1. SEO与AEO定位区分

SEO面向传统网页搜索引擎，核心目标是关键词网页排名；AEO（GEO/LLMO）面向生成式大模型，核心目标是站点内容被AI作为标准答案引用，二者互补，不可互相替代。

### 二、后续待执行动作

1. 短期（无需代码开发，被动等待）

持续监测DNS解析状态，等待DNSSEC DS记录全球缓存同步，待检测工具识别DNS-AID完整可信签名；

1. 中长期迭代（按需启用）

- 若项目后续新增开放组件API、在线交互工具，再补充`/.well-known/api-catalog`、MCP服务卡片等AI交互规范；
- 若追求`isitagentready.com`满分检测，评估开发Cloudflare Worker实现Markdown动态内容协商；

1. 新增发布校验清单

每次打包部署前校验三项基础配置：robots.txt可正常200访问、sitemap完整无缺失、dist目录`_headers`配置未丢失。

### 三、核心总结

AEO（答案引擎优化）是面向AI智能体的新一代站点标准化体系，对于无后端的纯静态文档官网，落地robots、sitemap、llms.txt、`_headers` Link头部这套通用基础机器可读配置，即可覆盖80%以上AI曝光收益；vite开发环境的headers配置仅本地生效，静态CDN Pages托管站点需使用平台专属静态配置文件`_headers`才能持久注入响应头，低成本合规实现RFC8288智能体发现规范，无需复杂边缘计算；无需盲目适配全部前沿Agent协议，所有优化方案均需结合站点技术架构与业务场景取舍，避免无意义开发投入。
