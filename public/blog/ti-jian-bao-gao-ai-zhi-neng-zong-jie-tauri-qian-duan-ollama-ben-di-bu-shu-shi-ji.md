---
title: "体检报告 AI 智能总结：Tauri 前端 + Ollama 本地部署实践"
slug: "ti-jian-bao-gao-ai-zhi-neng-zong-jie-tauri-qian-duan-ollama-ben-di-bu-shu-shi-ji"
date: 2026-06-22
updated: 2026-06-22
category: "开发日志"
section: "开发日志"
source: "https://zcnbjk09hu9v.feishu.cn/wiki/GNgAwZk6Pipgoxko7mXcpUDInIM"
source_token: "IRZZdOHLiofQsIxORLic7xN0nPf"
order: 0
description: "体检报告包含大量检验指标（血常规、生化、免疫等），患者普遍缺乏医学背景知识，难以理解异常指标的含义、严重程度及指标之间的关联。"
---
## 一、背景

体检报告包含大量检验指标（血常规、生化、免疫等），患者普遍缺乏医学背景知识，难以理解异常指标的含义、严重程度及指标之间的关联。

在体检系统中增加“AI 智能总结”功能，将异常指标列表自动转化为易读的自然语言报告，可以显著降低患者的阅读理解门槛，提升体检服务的体验价值。

我需要解决的核心问题是：**如何在有限的硬件条件下（卫生院普通办公电脑），实现高质量的体检报告自动总结生成。**

## 二、技术选型：为什么选 Ollama

### 2.1 整体方案

采用本地部署方案，不依赖云端 API，确保医疗数据不出院内网络：

```
体检系统（Tauri 前端）
       │
       ▼
┌──────────────────┐
│  Ollama Server   │
│  (本地服务端)     │
│  Qwen3-1.7B-GGUF │
└──────────────────┘
```

### 2.2 推理引擎对比：llama.cpp vs Ollama

在技术选型阶段，我对比了两种主流本地推理方案：

| 对比维度 | llama.cpp | Ollama |
|-|-|-|
| API 格式 | OpenAI 兼容（冗余字段多） | 原生精简格式 |
| 响应体积 | 较大 | 较小 |
| think/response 分离 | 配置复杂，实测未成功 | 原生支持 |
| 模型管理 | 需手动下载配置 | `ollama run` 一键拉取运行 |
| 开箱即用程度 | 需额外封装 | 开箱即用 |
| 大模型优势 | 更明显 | 一般 |
| 小模型适配 | 一般 | 更好 |

**关键差异分析**：

**(1) API 接口差异**

llama.cpp 提供 OpenAI 兼容接口（`/v1/chat/completions`），响应中包含 `id`、`object`、`created`、`usage` 等大量元数据字段。这些字段在云端 API 场景中是必要的，但在本地小模型场景中并不需要，反而增加了网络传输开销。

Ollama 原生接口（`/api/generate`）则更精简，只返回必要的推理内容，去除了冗余元数据。

**(2) think 与 response 的分离问题**

llama.cpp 实际上也提供原生接口，但在实测配置中，未能正确将模型输出的 `think`（思考过程）和最终 `response`（回答）部分区分开，前端无法分别处理。

Ollama 的 `/api/generate` 接口原生支持 `thinking` 和 `response` 字段分离：

```json
// Ollama 响应格式（流式）
{
  "thinking": "用户提供了...",  // 思考过程
  "response": "根据您的结果...", // 最终回答
  "done": false
}
```

前端可以分别处理两个字段：思考过程以“生成中…”的过渡态展示，最终回答流式渲染。用户体验更佳。

**(3) 模型管理差异**

- **llama.cpp**：需手动下载 GGUF 模型文件，配置 prompt 模板，封装 API 服务
- **Ollama**：`ollama run modelscope.cn/Qwen/Qwen3-1.7B-GGUF` 一键拉取并运行，无需额外配置

**(4) 场景适配性结论**

| 场景 | 推荐方案 | 原因 |
|-|-|-|
| 大模型（>=8B）、高性能服务器 | llama.cpp | 优化更极致，性能上限更高 |
| 小模型（<=3B）、普通办公电脑 | **Ollama** | API 更轻量，开箱即用，think/response 原生分离 |

在本项目中，硬件条件有限（普通办公电脑），选用的模型为 1.7B 小参数量级，因此最终选择 **Ollama** 作为推理服务端。

## 三、模型选型：Qwen3-1.7B-GGUF

| 属性 | 说明 |
|-|-|
| 模型名称 | Qwen3-1.7B-GGUF |
| 来源 | 魔塔社区（ModelScope） |
| 拉取命令 | `ollama run modelscope.cn/Qwen/Qwen3-1.7B-GGUF` |
| 参数量 | 1.7B（轻量级，适合本地 CPU 推理） |
| 格式 | GGUF（量化模型，资源占用低） |
| 选型理由 | 参数量适中，体检报告总结场景表现足够，普通办公电脑可运行 |

## 四、核心实现

### 4.1 Prompt 动态构造

根据异常指标数量动态调整 Prompt 粒度：

```typescript
const isLongList = items.length >= 10;

const prompt = isLongList
  ? `请根据以下体检异常指标生成一份简洁的体检报告总结。请用中文回复。

异常指标列表：
${items.map((item, index) => 
  `${index + 1}. ${item.itemName}：${item.resultValue} (参考值: ${item.refRange})`
).join("\n")}

要求：
1. 重点分析需要关注的异常项目，忽略轻微异常
2. 评估整体健康状况
3. 给出针对性的健康建议
4. 语言简洁明了
5. 最后添加说明：以上内容由AI智能生成，如有疑问，请联系您的责任医生。`
  : `请根据以下体检异常指标生成一份专业、简洁的体检报告总结，包括：
1. 主要异常项目分类和异常程度说明
2. 健康建议

异常指标列表：
${items.map((item, index) => 
  `${index + 1}. ${item.itemName}：${item.resultValue} (参考值: ${item.refRange})`
).join("\n")}

要求：
1. 总结应包含主要异常项目的分类和严重程度
2. 给出针对性的健康建议
3. 语言专业但易懂
4. 分段落输出，使用数字编号或项目符号
5. 最后添加说明：以上内容由AI智能生成，如有疑问，请联系您的责任医生。`;
```

**设计思路**：长列表（10项以上）场景，患者异常指标较多，需要更简洁的总结以降低阅读负担；短列表场景则可以更详细地展开分析。

### 4.2 调用 Ollama API

```typescript
const response = await fetch("http://192.168.1.16:11434/api/generate", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    model: "modelscope.cn/Qwen/Qwen3-1.7B-GGUF:latest",
    prompt: prompt,
    stream: true,        // 启用流式输出
  }),
  signal: abortControllerRef.current.signal,  // 支持取消
});
```

### 4.3 流式响应处理

```typescript
const reader = response.body.getReader();
const decoder = new TextDecoder("utf-8");
let fullResponse = "";

while (true) {
  const { done, value } = await reader.read();
  if (done) break;

  const chunk = decoder.decode(value, { stream: true });
  const data = JSON.parse(chunk);

  // 处理思考过程（过渡态展示）
  if (data.thinking) {
    setThinking((prev) => (prev || "") + data.thinking);
  }

  // 处理最终回答（流式渲染）
  if (data.response) {
    fullResponse += data.response;
    setAiSummary(fullResponse);
  }

  if (data.done) {
    setThinking(null);
    break;
  }
}
```

**关键设计**：

- `thinking` 字段：展示 AI 的思考过程，作为"生成中…"的过渡态，提升用户等待体验
- `response` 字段：最终回答内容，流式逐字渲染到界面
- `AbortController`：用户可随时取消生成，避免无效等待

### 4.4 错误处理

```typescript
try {
  // ... 生成逻辑
} catch (error) {
  if (error instanceof Error && error.name === "AbortError") {
    setAiSummary("已取消生成");
  } else {
    console.error("AI 生成总结失败:", error);
    setAiSummary("生成失败，请检查网络连接或 AI 服务状态");
  }
}
```

## 五、踩坑记录

### 踩坑一：llama.cpp 的 OpenAI 格式冗余

**现象**：使用 llama.cpp 的 OpenAI 兼容接口（`/v1/chat/completions`），同样一份体检数据，单次生成响应体达到 200+ KB。网络传输耗时增加，前端解析也需处理额外的嵌套结构。

**原因**：OpenAI 格式响应中包含大量元数据：

```json
{
  "id": "chatcmpl-xxx",
  "object": "chat.completion",
  "created": 1739000000,
  "model": "qwen3-1.7b",
  "usage": { "prompt_tokens": 123, "completion_tokens": 456, "total_tokens": 579 },
  "choices": [{ "message": { "content": "..." }, "finish_reason": "stop" }]
}
```

其中 `usage` 和顶层元数据在本地场景中并无实际用途，却占用了大量传输带宽。

**切换 Ollama 后的改进**：Ollama 原生格式更精简，不包含冗余元数据，响应体积显著降低。

### 踩坑二：llama.cpp 原生接口无法分离 think 和 response

**现象**：llama.cpp 实际上也提供原生接口（非 OpenAI 格式），但在配置测试中，无法正确区分模型输出的 `think` 部分和最终 `response` 部分。

**原因**：Qwen3 等模型的训练格式中，常以特殊标记区分思考过程和最终回答（如 `/*思考内容*/` 和 `最终回答`）。llama.cpp 原生接口未内置对这一格式的解析支持。

**Ollama 的优势**：Ollama 的 `/api/generate` 接口原生支持 `thinking` 和 `response` 字段分离，无需额外配置即可获得结构化的输出。

### 踩坑三：关于 llama.cpp 的客观定位

**纠偏**：llama.cpp 本身是优秀的推理引擎。实测问题主要源于：

1. OpenAI 兼容格式在本地小模型场景中天然存在冗余
2. 原生接口的 think/response 解析配置较为复杂

llama.cpp 在大模型（8B 及以上参数量）场景中的性能优化更极致，OpenAI 格式的元数据开销在大模型输出中占比相对较小，影响可以忽略。但在小模型（3B 以下）场景中，Ollama 在 API 简洁性和开箱即用体验上优势明显。

## 六、总结

**（1）技术选型要基于实测数据，而非盲目跟随社区口碑**

社区中 llama.cpp 的讨论热度更高，但在实际测试中，Ollama 在小模型 + 前端直调场景下更适合。建议在技术选型时结合自身场景做充分对比测试。

**（2）API 设计影响用户体验**

`thinking` 字段的分离看似微小，但在流式生成场景中，能让用户直观感受到 AI 的“思考过程”，缓解等待焦虑，这是一种有意义的交互优化。

**（3）本地部署的隐私价值**

所有推理均在院内本地服务器完成，体检数据不离开内网，满足医疗数据不出院的安全要求。相比云端 API 方案，这是本地部署最核心的优势——数据隐私不是“承诺”而是“默认”。

**（4）成本优势**

无需购买 GPU 云服务或 API 调用费用，普通办公电脑 + 1.7B 量化模型即可满足需求，运维成本极低，适合基层医疗机构的场景。

**（5）统一技术栈的复用价值**

前端直接调用 Ollama API，不引入额外的后端服务。整个方案复用现有的 Tauri 应用框架，新增功能无需部署新的服务组件，降低了系统的整体复杂度。

## 附录：参考资源

| 资源 | 地址 |
|-|-|
| Qwen3-1.7B-GGUF 模型 | https://modelscope.cn/models/Qwen/Qwen3-1.7B-GGUF |
| Ollama 官方文档 | https://ollama.com/docs |
| Ollama API 文档 | https://github.com/ollama/ollama/blob/main/docs/api.md |
