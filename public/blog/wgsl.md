---
title: "WGSL"
slug: "wgsl"
date: 2026-06-27
updated: 2026-06-28
category: "开发日志"
section: "WebGPU 实战笔记"
source: "https://zcnbjk09hu9v.feishu.cn/wiki/UrL1wmNQKieL27kYF5Oco1Sinze"
source_token: "GmPEdn9I5o56ANxDsl6cIDg3nJe"
order: 0
description: "WGSL（WebGPU Shading Language）是 WebGPU 专属的着色器语言，运行在 GPU 上。"
---
## 1. WGSL 是什么

WGSL（WebGPU Shading Language）是 WebGPU 专属的着色器语言，运行在 GPU 上。它替代了 WebGL 时代的 GLSL，语法更像 Rust，内置对 `vec`/`mat` 类型的原生支持，且**强制列主序**存储矩阵。

在 WebGPU 中，WGSL 代码以字符串形式传入 `device.createShaderModule()` 编译，随后挂载到渲染管线中使用。

## 2. 着色器入口点

WGSL 使用 `@vertex` 和 `@fragment` 标记入口函数，GPU 会自动调用它们：

| 装饰器 | 说明 |
|-|-|
| `@vertex` | 顶点着色器入口，逐顶点执行，输出裁剪坐标 |
| `@fragment` | 片元着色器入口，逐像素执行，输出颜色 |
| `@compute` | 计算着色器入口，用于通用计算 |

```rust
@vertex
fn main() -> @builtin(position) vec4f {
    // 逐顶点执行...
}

@fragment
fn main() -> @location(0) vec4f {
    // 逐像素执行...
}
```

## 3. 内置类型

| WGSL | 说明 |
|-|-|
| `f32` / `i32` / `u32` | 浮点 / 有符号整数 / 无符号整数 |
| `vec2f` / `vec3f` / `vec4f` | 2 / 3 / 4 维浮点向量 |
| `vec2i` / `vec3i` / `vec4i` | 2 / 3 / 4 维整数向量 |
| `mat2x2f` / `mat3x3f` / `mat4x4f` | 2 / 3 / 4 阶浮点矩阵，**列主序** |
| `array<T, N>` | 定长数组 |

**矩阵下标示例**：

```rust
var m: mat4x4f;
let col0 = m[0];   // 取第 0 列（vec4f）
let val = m[2][1]; // 第 2 列第 1 行（从 0 开始）
```

## 4. 属性绑定

WGSL 通过\*\*属性（Attributes）\*\*与 CPU 数据对接：

| 属性 | 用途 | 示例 |
|-|-|-|
| `@location(n)` | 指定顶点属性槽位，或片元输出颜色槽位 | `@location(0) var pos: vec3f;` |
| `@builtin(position)` | GPU 内置变量，如顶点输出位置 | `@builtin(position) var outPos: vec4f;` |
| `@group(n)` | 指定绑定组索引 | `@group(0) @binding(0) var<uniform> uMVP: mat4x4f;` |
| `@binding(n)` | 指定绑定组内的绑定槽位 | 同上 |

> **详细语法参考**：[WGSL 官方文档](https://www.w3.org/TR/WGSL/)
