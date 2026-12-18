---
title: "旋转矩阵（Rotation Matrix）"
slug: "xuan-zhuan-ju-zhen"
date: 2026-06-25
updated: 2026-06-28
category: "开发日志"
section: "WebGPU 实战笔记"
source: "https://zcnbjk09hu9v.feishu.cn/wiki/P4lFwkGFaiijpjkFXHiccGuHnte"
source_token: "YovVdKhupoksNyxj9LJcIR8Rnlh"
order: 0
description: "旋转矩阵用于在不改变模型尺寸、顶点间距的前提下，围绕坐标轴旋转物体。"
---
## 1. 核心定义

旋转矩阵用于在**不改变模型尺寸、顶点间距**的前提下，围绕坐标轴旋转物体。在图形学中，旋转是构建模型朝向、相机视角的核心操作。

**与正交矩阵的关系**：旋转矩阵是行列式 $\det = +1$ 的正交矩阵，其列向量两两垂直、模长为 1，且无镜像翻转。

**坐标系差异**：WebGPU 采用 Z 轴朝向屏幕内部的右手坐标系，传入正弧度时视觉效果为**顺时针旋转**（与传统数学中 Z 轴朝外的方向相反）。

## 2. 数学表达

**绕 Y 轴旋转**（最为常用，用于物体水平转向）：

设旋转角度为 $\theta$，Y 坐标保持不变，X 和 Z 在平面内旋转。

$$\begin{bmatrix}X_{out} \\Y_{out} \\Z_{out} \\W_{out}\end{bmatrix}=\begin{bmatrix}\cos\theta & 0 & -\sin\theta & 0 \\0 & 1 & 0 & 0 \\\sin\theta & 0 & \cos\theta & 0 \\0 & 0 & 0 & 1\end{bmatrix}\cdot\begin{bmatrix}x_{in} \\y_{in} \\z_{in} \\w_{in}\end{bmatrix}$$

**展开为方程组**：

$$\begin{cases}X_{out} = x_{in}\cos\theta - z_{in}\sin\theta \\Y_{out} = y_{in} \\Z_{out} = x_{in}\sin\theta + z_{in}\cos\theta \\W_{out} = w_{in}\end{cases}$$

**原理简述**：Y 轴为旋转轴，该轴分量保持不变；X 和 Z 构成二维平面，极坐标下旋转 $\theta$ 角度，代入和角公式即得上述耦合关系。

**列主序数组下标映射**：

旋转矩阵在列主序 Float32Array 中的排布（下标公式：`索引 = 列号 × 4 + 行号`）：

```
[  m[0]   m[4]   m[8]   m[12] ]      [  cosθ   0     sinθ   0  ]
[  m[1]   m[5]   m[9]   m[13] ]  =   [  0      1     0      0  ]
[  m[2]   m[6]   m[10]  m[14] ]      [ -sinθ   0     cosθ   0  ]
[  m[3]   m[7]   m[11]  m[15] ]      [  0      0     0      1  ]
```

- 列索引 = 输入分量`（x/y/z/w）`
- 行索引 = 输出分量`（X/Y/Z/W）`

## 3. 代码实现

```typescript
import { identity } from './identity';

export type Mat4 = Float32Array;

/**
 * 生成绕 Y 轴旋转的 4×4 列主序旋转矩阵
 * @param rad 旋转弧度（正值为顺时针，因 WebGPU Z 轴朝内）
 * @returns Mat4 列主序旋转矩阵
 */
export function rotationY(rad: number): Mat4 {
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  const m = identity();

  // 列主序赋值：index = 列 × 4 + 行
  m[0] = c;   // 列0行0: Xout = xin * cosθ
  m[2] = -s;  // 列2行0: Xout = zin * (-sinθ)
  m[8] = s;   // 列0行2: Zout = xin * sinθ
  m[10] = c;  // 列2行2: Zout = zin * cosθ
  // m[5] = 1（Y 轴保持不变，identity 已预设）
  // m[15] = 1（齐次 W 保持不变，identity 已预设）

  return m;
}
```

**其他轴的旋转矩阵**（供参考）：

绕 X 轴旋转：

$$\begin{bmatrix}1 & 0 & 0 & 0 \\0 & \cos\theta & -\sin\theta & 0 \\0 & \sin\theta & \cos\theta & 0 \\0 & 0 & 0 & 1\end{bmatrix}$$

绕 Z 轴旋转：

$$\begin{bmatrix}\cos\theta & -\sin\theta & 0 & 0 \\\sin\theta & \cos\theta & 0 & 0 \\0 & 0 & 1 & 0 \\0 & 0 & 0 & 1\end{bmatrix}$$

## 4. 工程价值

- **模型朝向**：使物体水平旋转面向目标方向。
- **相机环绕**：围绕物体旋转视角（结合平移矩阵）。
- **与正交矩阵的关系**：旋转矩阵的正交性保证了变换后模型不发生扭曲，求逆可直接用转置（$M^{-1}=M^T$）。

## 5. 本章速记

1. **核心公式**：绕 Y 轴旋转时，X 和 Z 耦合（$\cos\theta$ 和 $\pm\sin\theta$），Y 不变。
2. **矩阵位置**：$\cos\theta$ 在对角线（m[0]、m[10]），$\sin\theta$ 在反对角线（m[2]、m[8]），符号注意 m[2] 为负。
3. **坐标系差异**：WebGPU 中正弧度视觉为顺时针（Z 轴朝内）。
4. **正交性**：旋转矩阵 $\det=+1$，属于正交矩阵，求逆等价于转置。
