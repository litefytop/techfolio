---
title: "第三章：WASM 集成"
slug: "di-san-zhang-wasm-ji-cheng"
date: 2026-07-13
updated: 2026-07-16
category: "开发日志"
section: "点云开发手册"
source: "https://zcnbjk09hu9v.feishu.cn/wiki/T8m3w8N0rirFX5kxtCzcsdGDnqd"
source_token: "UGsQdq09Coo42Ix7r6ccRiqVnGe"
order: 0
description: "将 PCD 解析器和体素滤波编译为 WASM 模块，让 JavaScript 能够调用。"
---
## 本章目标

将 PCD 解析器和体素滤波编译为 WASM 模块，让 JavaScript 能够调用。

## 为什么需要 WASM

| 方案 | 优点 | 缺点 |
|-|-|-|
| 纯 JS 解析 | 无需编译，直接运行 | 慢（百万点 4-5 秒） |
| WASM（Rust） | 快（百万点 < 1 秒），类型安全 | 需要编译环境 |

## 整体流程

```
┌─────────────────────────────────────────────────────┐
│ Rust 源码                                          │
│ - pcd_parser.rs                                    │
│ - voxel_filter.rs                                  │
│ - lib.rs（导出函数）                                │
└──────────────────────────┬──────────────────────────┘
                           │ wasm-pack build
                           ▼
┌─────────────────────────────────────────────────────┐
│ WASM 模块                                          │
│ - .wasm 二进制文件                                  │
│ - .js 胶水代码（自动生成）                          │
└──────────────────────────┬──────────────────────────┘
                           │ import
                           ▼
┌─────────────────────────────────────────────────────┐
│ JavaScript 调用                                     │
│ import init, { process_pcd } from './pkg/xxx.js'   │
└─────────────────────────────────────────────────────┘
```

## 步骤 1：项目结构

```
pcd_viewer/
├── Cargo.toml
├── src/
│   ├── lib.rs          ← WASM 导出函数
│   ├── pcd_parser.rs   ← 解析器
│   └── voxel_filter.rs ← 体素滤波
├── web/
│   ├── index.html
│   └── main.js         ← 调用 WASM
└── test/
    └── sample.pcd
```

## 步骤 2：Cargo.toml 配置

```
[package]
name = "pcd_viewer"
version = "0.1.0"
edition = "2021"

[lib]
crate-type = ["cdylib"]

[dependencies]
wasm-bindgen = "0.2"
```

## 步骤 3：导出函数

在 `src/lib.rs` 中，使用 `#[wasm_bindgen]` 宏导出函数：

```
use wasm_bindgen::prelude::*;

mod pcd_parser;
mod voxel_filter;

#[wasm_bindgen]
pub fn process_pcd(data: &[u8], voxel_size: f32) -> Vec<f32> {
    // 1. 解析 PCD
    let points = match pcd_parser::parse_pcd(data) {
        Ok(p) => p,
        Err(_) => return Vec::new(),
    };

    // 2. 体素滤波
    let filtered = voxel_filter::voxel_filter(&points, voxel_size);

    // 3. 展平为 [x, y, z, x, y, z, ...]
    let mut flat = Vec::with_capacity(filtered.len() * 3);
    for p in filtered {
        flat.push(p.x);
        flat.push(p.y);
        flat.push(p.z);
    }
    flat
}
```

## 步骤 4：编译 WASM

```
wasm-pack build --target web --out-dir ./web/pkg
```

编译产物：

- `web/pkg/pcd_viewer_bg.wasm` - WASM 二进制
- `web/pkg/pcd_viewer.js` - 胶水代码
- `web/pkg/pcd_viewer.d.ts` - TypeScript 类型

## 步骤 5：JavaScript 调用

```javascript
// 导入 WASM 模块
import init, { process_pcd } from './pkg/pcd_viewer.js';

// 加载 WASM
await init();

// 读取 PCD 文件（从 File 对象）
const arrayBuffer = await file.arrayBuffer();
const data = new Uint8Array(arrayBuffer);

// 调用 WASM 函数
const voxel_size = 0.05;
const result = process_pcd(data, voxel_size);

// result 是 Float32Array，按 [x, y, z, x, y, z, ...] 排列
// 传给 Three.js 渲染
```

## 步骤 6：前端集成要点

**文件读取**：

```javascript
const reader = new FileReader();
reader.onload = (e) => {
    const data = new Uint8Array(e.target.result);
    const result = process_pcd(data, voxel_size);
    // 渲染 result
};
reader.readAsArrayBuffer(file);
```

**返回值处理**：

`process_pcd` 返回 `Vec<f32>`，WASM 绑定会自动转换为 JavaScript 的 `Float32Array`。

```
// Rust 返回 Vec<f32>
// JS 接收为 Float32Array
const positions = process_pcd(data, 0.05);
// positions: Float32Array [x1, y1, z1, x2, y2, z2, ...]
```

## 错误处理

Rust 端：

```
#[wasm_bindgen]
pub fn process_pcd(data: &[u8], voxel_size: f32) -> Vec<f32> {
    match pcd_parser::parse_pcd(data) {
        Ok(points) => {
            let filtered = voxel_filter::voxel_filter(&points, voxel_size);
            // 展平返回
        }
        Err(e) => {
            // 通过 console.error 输出错误
            web_sys::console::error_1(&format!("Parse error: {}", e).into());
            Vec::new()  // 返回空数组
        }
    }
}
```

JS 端：

```javascript
const result = process_pcd(data, voxel_size);
if (result.length === 0) {
    // 解析失败，显示错误
    showError('Failed to parse PCD file');
    return;
}
// 正常渲染
```
