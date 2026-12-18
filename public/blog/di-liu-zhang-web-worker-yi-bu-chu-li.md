---
title: "第六章：Web Worker 异步处理"
slug: "di-liu-zhang-web-worker-yi-bu-chu-li"
date: 2026-07-13
updated: 2026-07-16
category: "开发日志"
section: "点云开发手册"
source: "https://zcnbjk09hu9v.feishu.cn/wiki/PTjOwQSSQiGf7jk1O7WcGwt6nwG"
source_token: "ThzadVQRtonFivxRwpIcMWxvnXf"
order: 0
description: "将 WASM 解析和滤波放到 Web Worker 中执行，避免阻塞 UI 主线程。"
---
## 本章目标

将 WASM 解析和滤波放到 Web Worker 中执行，避免阻塞 UI 主线程。

## 为什么需要 Web Worker

| 方案 | 问题 |
|-|-|
| 主线程直接执行 | 解析期间页面卡死，无法操作 |
| Web Worker 异步执行 | UI 保持流畅，可显示加载进度 |

**JavaScript 是单线程**。长时间任务（如解析百万点云）会阻塞主线程，导致用户无法滚动、点击、拖拽。用户体验极差。

Web Worker 在独立线程中执行任务，主线程只负责 UI，互不阻塞。

## 整体架构

```
┌─────────────────────────────────────────────────────────────┐
│ 主线程（UI）                                               │
│ ┌─────────────────────────────────────────────────────────┐ │
│ │ - 文件上传界面                                         │ │
│ │ - 进度条 / 状态文字                                    │ │
│ │ - Three.js 场景渲染                                    │ │
│ └─────────────────────────────────────────────────────────┘ │
│                            │                                │
│                     postMessage()                           │
│                     (发送文件数据)                          │
│                            ▼                                │
└─────────────────────────────────────────────────────────────┘
┌─────────────────────────────────────────────────────────────┐
│ Web Worker（计算线程）                                     │
│ ┌─────────────────────────────────────────────────────────┐ │
│ │ - 加载 WASM 模块                                       │ │
│ │ - 执行解析（PCD）                                      │ │
│ │ - 执行滤波（体素）                                     │ │
│ └─────────────────────────────────────────────────────────┘ │
│                            │                                │
│                     postMessage()                           │
│                     (返回点云数据)                          │
│                            ▼                                │
└─────────────────────────────────────────────────────────────┘
┌─────────────────────────────────────────────────────────────┐
│ 主线程（UI）                                               │
│ ┌─────────────────────────────────────────────────────────┐ │
│ │ - 接收点云数据                                         │ │
│ │ - 更新 Three.js 场景                                   │ │
│ │ - 隐藏 Loading                                         │ │
│ └─────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────┘
```

## 步骤 1：创建 Worker 文件

`web/worker.js`：

```javascript
// Worker 线程代码
let wasmModule = null;

// 加载 WASM 模块
async function loadWasm() {
    if (wasmModule) return wasmModule;
    const module = await import('./pkg/pcd_viewer.js');
    await module.default();  // 初始化 WASM
    wasmModule = module;
    return wasmModule;
}

// 监听主线程消息
self.addEventListener('message', async (event) => {
    const { type, data, voxelSize } = event.data;

    if (type === 'process') {
        try {
            // 确保 WASM 已加载
            const wasm = await loadWasm();

            // 执行解析 + 滤波
            const result = wasm.process_pcd(data, voxelSize);

            // 返回结果给主线程
            self.postMessage({
                type: 'result',
                points: result.buffer,  // 传递 ArrayBuffer
                count: result.length / 3
            });
        } catch (error) {
            self.postMessage({
                type: 'error',
                message: error.message
            });
        }
    }
});
```

## 步骤 2：主线程管理 Worker

`web/main.js`：

```javascript
let worker = null;
let processingId = 0;

// 创建 Worker
function createWorker() {
    worker = new Worker('worker.js', { type: 'module' });

    worker.addEventListener('message', (event) => {
        const msg = event.data;

        switch (msg.type) {
            case 'result':
                handleResult(msg);
                break;
            case 'error':
                handleError(msg);
                break;
        }
    });
}

// 处理结果
function handleResult(msg) {
    // 从 ArrayBuffer 重建 Float32Array
    const points = new Float32Array(msg.points);
    renderPoints(points, msg.count);
    hideLoading();
}

// 处理错误
function handleError(msg) {
    showError(msg.message);
    hideLoading();
}

// 处理文件
function processFile(file, voxelSize) {
    const reader = new FileReader();
    reader.onload = (e) => {
        const data = new Uint8Array(e.target.result);

        // 显示加载状态
        showLoading();

        // 发送到 Worker
        worker.postMessage({
            type: 'process',
            data: data,
            voxelSize: voxelSize
        });
    };
    reader.readAsArrayBuffer(file);
}
```

## 步骤 3：加载状态管理

```javascript
function showLoading() {
    document.getElementById('loading').style.display = 'block';
    document.getElementById('progress-bar').style.width = '0%';
}

function hideLoading() {
    document.getElementById('loading').style.display = 'none';
}

// 简单进度模拟（因为 WASM 内无法回调）
let progressInterval = null;

function showLoading() {
    document.getElementById('loading').style.display = 'block';
    let progress = 0;
    progressInterval = setInterval(() => {
        progress += Math.random() * 5 + 2;
        if (progress > 90) progress = 90;
        document.getElementById('progress-bar').style.width = progress + '%';
    }, 200);
}

function hideLoading() {
    clearInterval(progressInterval);
    document.getElementById('progress-bar').style.width = '100%';
    setTimeout(() => {
        document.getElementById('loading').style.display = 'none';
    }, 300);
}
```

## 步骤 4：完整调用流程

```javascript
// 初始化
createWorker();

// 用户上传文件
document.getElementById('fileInput').addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const voxelSize = parseFloat(
        document.getElementById('voxelSize').value
    ) || 0.05;

    processFile(file, voxelSize);
});
```

## 数据传递：Transferable Objects

默认情况下，`postMessage` 会拷贝数据。对于大量点云数据，拷贝开销不可忽视。

**使用 Transferable 实现零拷贝传递**：

Worker 端：

```javascript
// 将 ArrayBuffer 的所有权转移给主线程
self.postMessage({
    type: 'result',
    points: result.buffer,
    count: result.length / 3
}, [result.buffer]);  // 标记为转移
```

主线程接收后，`result.buffer` 在 Worker 中已不可用，所有权已转移给主线程。

**限制**：只能转移 `ArrayBuffer`，不能转移 `Float32Array` 本身。主线程需要从 `ArrayBuffer` 重建：

```javascript
const points = new Float32Array(msg.points);
```

## 错误处理

| 场景 | 处理方式 |
|-|-|
| WASM 加载失败 | 提示用户刷新页面 |
| 解析失败（格式错误） | 提示文件格式不合法 |
| 文件过大（内存不足） | 提示文件过大，建议压缩 |
| Worker 崩溃 | 重启 Worker，提示用户重试 |

```javascript
// 重启 Worker
function restartWorker() {
    if (worker) {
        worker.terminate();
    }
    createWorker();
}
```
