---
title: "缩放矩阵（Scale Matrix）"
slug: "suo-fang-ju-zhen"
date: 2026-06-27
updated: 2026-06-28
category: "开发日志"
section: "WebGPU 实战笔记"
source: "https://zcnbjk09hu9v.feishu.cn/wiki/NT1BwFVGdiKrYfkK38LcfzWwn1f"
source_token: "JuGedmJ66oOpD2xMZ9wcmettnLg"
order: 0
description: "缩放矩阵用于控制模型三轴尺寸，分为均匀缩放（三轴系数相同）与非均匀缩放（三轴系数不同）。"
---
## 1. 核心定义

缩放矩阵用于控制模型三轴尺寸，分为**均匀缩放**（三轴系数相同）与**非均匀缩放**（三轴系数不同）。缩放值大于 1 放大，介于 0 到 1 之间缩小，负数会产生镜像翻转效果。

**与镜像矩阵的关系**：当任一轴向缩放系数为 -1 时，等价于该轴向的镜像/反射矩阵，其行列式 $\det = -1$，属于正交矩阵篇中定义的“镜像矩阵”。

## 2. 数学表达

**缩放矩阵形态**（缩放系数为 $s_x, s_y, s_z$）：

```
[ sx   0    0    0  ]
[ 0    sy   0    0  ]
[ 0    0    sz   0  ]
[ 0    0    0    1  ]
```

**与顶点相乘**：

$$\begin{bmatrix}s_x & 0 & 0 & 0 \\0 & s_y & 0 & 0 \\0 & 0 & s_z & 0 \\0 & 0 & 0 & 1\end{bmatrix}\cdot\begin{bmatrix}x \\ y \\ z \\ 1\end{bmatrix}=\begin{bmatrix}s_x \cdot x \\ s_y \cdot y \\ s_z \cdot z \\ 1\end{bmatrix}$$

**取值约束**：

| 系数值 | 效果 |
|-|-|
| 1 | 无缩放（等价单位矩阵） |
| > 1 | 对应轴向放大 |
| 0 < 系数 < 1 | 对应轴向缩小 |
| 0 | 该轴坐标全部归零，图形坍缩至平面/点 |
| < 0 | 轴向镜像翻转（如 `sx = -1` 即沿 X 轴镜像） |

**列主序数组下标映射**：

缩放矩阵在列主序 `Float32Array` 中的排布（下标公式：`索引 = 列号 × 4 + 行号`）：

```
[  m[0]   m[4]   m[8]   m[12] ]      [  sx    0      0      0   ]
[  m[1]   m[5]   m[9]   m[13] ]  =   [  0     sy     0      0   ]
[  m[2]   m[6]   m[10]  m[14] ]      [  0     0      sz     0   ]
[  m[3]   m[7]   m[11]  m[15] ]      [  0     0      0      1   ]
```

缩放系数存储于对角线（下标 0、5、10），齐次分量固定为 1（下标 15）。

## 3. 代码实现

```typescript
import { identity } from './identity';

export type Mat4 = Float32Array;

/**
 * 生成 4×4 列主序缩放矩阵
 * @param sx X 轴缩放系数
 * @param sy Y 轴缩放系数
 * @param sz Z 轴缩放系数
 * @returns Mat4 列主序缩放矩阵
 */
export function scaling(sx: number, sy: number, sz: number): Mat4 {
  const m = identity();
  // 对角线存储缩放系数（列主序下标 0、5、10）
  m[0] = sx;
  m[5] = sy;
  m[10] = sz;
  // m[15] = 1（identity 已预设）
  return m;
}
```

## 4. 工程价值

- **模型大小控制**：调整物体尺寸适配场景比例。
- **反向缩放**：负系数实现镜像翻转（反射特效），与正交矩阵篇的“$\det = -1$ 为镜像矩阵”对应。
- **变换组合**：与旋转、平移矩阵相乘，构建模型矩阵（Model Matrix）。

## 5. 本章速记

1. **矩阵形态**：仅对角线存放三轴缩放系数（m[0]、m[5]、m[10]），其余交叉项全部置零。
2. **取值效果**：$>1$ 放大，$(0,1)$ 缩小，负数镜像翻转，0 导致坍缩。
3. **与镜像的关系**：任一轴系数为 -1 时，等价于该轴向的镜像矩阵（$\det = -1$）。
