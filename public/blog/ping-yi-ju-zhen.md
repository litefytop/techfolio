---
title: "平移矩阵（Translation Matrix）"
slug: "ping-yi-ju-zhen"
date: 2026-06-27
updated: 2026-06-28
category: "开发日志"
section: "WebGPU 实战笔记"
source: "https://zcnbjk09hu9v.feishu.cn/wiki/Vk6TwHj89i1zNYkfgiBcSCkfnNb"
source_token: "RJZzdR3Gno6JImxEnx6cPQVenkg"
order: 0
description: "平移矩阵用于在不改变顶点尺寸、角度、朝向的前提下，对模型整体坐标进行轴向偏移，实现位移效果。"
---
## 1. 核心定义

平移矩阵用于在**不改变顶点尺寸、角度、朝向**的前提下，对模型整体坐标进行轴向偏移，实现位移效果。它是场景布局、模型定位的核心基础能力。

**齐次坐标的必要性**：标准三维向量 $\mathbb{R}^3$ 无法用 3×3 矩阵表达平移（线性变换要求原点固定）。图形学通过引入齐次坐标 $\mathbb{R}^4$，将平移编码到 4×4 矩阵的第四列中。

- 位置向量：$w = 1$，平移分量生效
- 方向向量：$w = 0$，平移分量失效（仅保留旋转、缩放）

## 2. 数学表达

**平移矩阵形态**（平移量为 $t_x, t_y, t_z$）：

$$\begin{bmatrix}1 & 0 & 0 & t_x \\0 & 1 & 0 & t_y \\0 & 0 & 1 & t_z \\0 & 0 & 0 & 1\end{bmatrix}$$

**与顶点相乘**：

$$\begin{bmatrix}1 & 0 & 0 & t_x \\0 & 1 & 0 & t_y \\0 & 0 & 1 & t_z \\0 & 0 & 0 & 1\end{bmatrix}\cdot\begin{bmatrix}x \\ y \\ z \\ 1\end{bmatrix}=\begin{bmatrix}x + t_x \\ y + t_y \\ z + t_z \\ 1\end{bmatrix}$$

**原理简述**：矩阵前三列保持单位矩阵，完整保留原始坐标信息；第四列存储三轴偏移量，依托 $w=1$ 的加权特性叠加到原始坐标上，实现纯位移。

**列主序数组下标映射**：

平移矩阵在列主序 `Float32Array` 中的排布（下标公式：`索引 = 列号 × 4 + 行号`）：

```
[  m[0]   m[4]   m[8]   m[12] ]      [  1      0      0      tx  ]
[  m[1]   m[5]   m[9]   m[13] ]  =   [  0      1      0      ty  ]
[  m[2]   m[6]   m[10]  m[14] ]      [  0      0      1      tz  ]
[  m[3]   m[7]   m[11]  m[15] ]      [  0      0      0      1   ]
```

平移分量固定存储于第四列（下标 12、13、14），分别对应 X、Y、Z 轴偏移量。

## 3. 代码实现

```typescript
import { identity } from './identity';

export type Mat4 = Float32Array;

/**
 * 生成 4×4 列主序平移矩阵
 * @param x X 轴平移偏移量
 * @param y Y 轴平移偏移量
 * @param z Z 轴平移偏移量
 * @returns Mat4 列主序平移矩阵
 */
export function translation(x: number, y: number, z: number): Mat4 {
  const m = identity();
  // 列主序第四列（下标 12~14），对应 XYZ 平移分量
  m[12] = x;
  m[13] = y;
  m[14] = z;
  return m;
}
```

## 4. 工程价值

- **模型定位**：将物体放置于场景中任意位置。
- **相机控制**：平移视图矩阵实现场景漫游。
- **变换组合**：与旋转、缩放矩阵相乘，构建模型矩阵（Model Matrix）。
- **性能特点**：纯线性变换，无透视除法、无非线性畸变，运算开销极低。

## 5. 本章速记

1. **矩阵形态**：前三列为单位矩阵，第四列存储平移量（$t_x, t_y, t_z$）。
2. **列主序存储**：平移分量固定在下标 12、13、14。
3. **齐次坐标**：$w=1$ 时平移生效，$w=0$ 时平移失效（方向向量不受位移影响）。
