---
title: "正交投影矩阵（Orthographic Projection Matrix）"
slug: "zheng-jiao-tou-ying-ju-zhen"
date: 2026-06-27
updated: 2026-06-28
category: "开发日志"
section: "WebGPU 实战笔记"
source: "https://zcnbjk09hu9v.feishu.cn/wiki/ZvCow30PxiN5e6kpsB7c7LvMnig"
source_token: "JKmAdjD3ZoL5RcxYNEocQ3ANnSd"
order: 0
description: "正交投影矩阵用于将相机空间中的轴对齐长方体视盒（View Box）映射到 WebGPU 的归一化设备坐标系（NDC）中。"
---
## 1. 核心定义

正交投影矩阵用于将相机空间中的轴对齐长方体视盒（View Box）映射到 WebGPU 的归一化设备坐标系（NDC）中。视线相互平行，无近大远小效果，物体在任意深度下屏幕尺寸完全一致。多用于 2D 画布、UI 渲染、工业三视图等无透视需求的场景。

> 缩放矩阵改变物体本身的尺寸（局部大小）；正交投影改变观察窗口的大小（视口范围），物体在视口中的相对位置不变。

## 2. 数学表达

**正交投影矩阵形态**（参数：`left`, `right`, `bottom`, `top`, `near`, `far`）：

```
[ 2/(r-l)    0         0      -(r+l)/(r-l) ]
[   0       2/(t-b)    0      -(t+b)/(t-b) ]
[   0         0       1/(n-f)  -n/(n-f)     ]
[   0         0         0          1        ]
```

**推导逻辑**：正交投影的本质是将视盒区间 $[left, right]$、$[bottom, top]$、$[near, far]$ 分别线性映射到 NDC 的 $[-1, 1]$、$[-1, 1]$、$[0, 1]$。

**以 X 轴为例**：

设线性映射 $X_{ndc} = a \cdot X_{cam} + b$，边界约束：

- $X_{cam} = left \Rightarrow X_{ndc} = -1$
- $X_{cam} = right \Rightarrow X_{ndc} = 1$

已知：

$$  -1 = a \cdot left + b \quad \text{......(1)}$$

$$  1 = a \cdot right + b \quad \text{......(2)}$$

现在用 **(2)式 减去 (1)式**（右边减右边，左边减左边）：

$$  1 - (-1) = (a \cdot right + b) - (a \cdot left + b)$$

左边：$1 - (-1) = 2$

右边：$a \cdot right - a \cdot left + b - b = a \cdot (right - left)$

联立解得：

$$a = \frac{2}{right - left}, \quad b = -\frac{right + left}{right - left}$$

Y 轴推导完全相同。Z 轴推导同理，深度映射到 $[0, 1]$：

$$Z_{ndc} = \frac{Z_{cam} - near}{far - near}$$

> **符号说明**：`cam` 表示相机空间（camera space），`ndc` 表示归一化设备坐标空间。

**列主序数组下标映射**：

```
[  m[0]   m[4]   m[8]   m[12] ]      [  2/(r-l)   0         0       -(r+l)/(r-l) ]
[  m[1]   m[5]   m[9]   m[13] ]  =   [  0         2/(t-b)   0       -(t+b)/(t-b) ]
[  m[2]   m[6]   m[10]  m[14] ]      [  0         0         1/(n-f)  -n/(n-f)     ]
[  m[3]   m[7]   m[11]  m[15] ]      [  0         0         0          1          ]
```

## 3. 代码实现

```typescript
export type Mat4 = Float32Array;

/**
 * 生成 4×4 列主序正交投影矩阵
 * @param left   视盒左边界
 * @param right  视盒右边界
 * @param bottom 视盒下边界
 * @param top    视盒上边界
 * @param near   近裁剪面（对应深度 0）
 * @param far    远裁剪面（对应深度 1）
 * @returns Mat4 列主序正交投影矩阵
 */
export function orthographic(
  left: number,
  right: number,
  bottom: number,
  top: number,
  near: number,
  far: number
): Mat4 {
  const lr = 1 / (right - left);
  const bt = 1 / (top - bottom);
  const nf = 1 / (near - far);

  const m = new Float32Array(16);

  // 列主序赋值：index = 列 × 4 + 行
  m[0] = 2 * lr;              // X 轴缩放
  m[12] = -(right + left) * lr; // X 轴平移

  m[5] = 2 * bt;              // Y 轴缩放
  m[13] = -(top + bottom) * bt; // Y 轴平移

  m[10] = nf;                 // Z 轴缩放
  m[14] = -near * nf;         // Z 轴平移

  m[15] = 1;                  // 齐次 w 保持为 1

  return m;
}
```

## 4. 工程价值

- **2D 渲染/UI**：UI 元素和 2D 精灵使用正交投影，避免透视畸变。
- **工业/工程视图**：三视图（正视图、俯视图、侧视图）使用正交投影保持真实比例。
- **阴影贴图**：平行光阴影使用正交投影，保证阴影贴图采样均匀。
- **性能优势**：纯线性变换，无透视除法，运算开销低。

## 5. 本章速记

1. **核心作用**：将视盒（轴对齐长方体）线性映射到 NDC 立方体，无近大远小。
2. **入参约束**：$right \ne left$、$top \ne bottom$、$far \ne near$，否则除零崩溃。
3. **深度区间**：WebGPU 深度范围为 $[0, 1]$，近裁剪面对应 0，远裁剪面对应 1。
