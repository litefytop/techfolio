---
title: "逆矩阵（Inverse Matrix）"
slug: "ni-ju-zhen"
date: 2026-06-27
updated: 2026-06-28
category: "开发日志"
section: "WebGPU 实战笔记"
source: "https://zcnbjk09hu9v.feishu.cn/wiki/GPrYwSCXti30M1kYkXkcf0wlnhb"
source_token: "V5izdsV5BofEQwxln8TcRleFn0c"
order: 0
description: "若矩阵 $M$ 存在逆矩阵 $M^{-1}$，满足："
---
## 1. 核心定义

若矩阵 $M$ 存在逆矩阵 $M^{-1}$，满足：

**M · M^(-1) = I**

其中 $I$ 为单位矩阵。逆矩阵的作用是**撤销原矩阵的全部变换**，将变换后的坐标恢复至变换前的状态。

## 2. 数学表达

**存在条件**：矩阵可逆的充要条件是行列式 det(M) ≠ 0。当 det(M) 趋近 0 时，矩阵不可逆（空间坍缩，无唯一反向变换）。

**重要推论**：对于**纯旋转正交矩阵**，满足 **M^(-1) = M^T**，可直接用转置替代完整求逆。

**4×4 矩阵求逆公式**（列主序，伴随矩阵法）：

对于列主序矩阵 M，展开为如下视图：

```
[ a00  a01  a02  a03 ]   对应数组  [ m[0]  m[4]  m[8]  m[12] ]
[ a10  a11  a12  a13 ]             [ m[1]  m[5]  m[9]  m[13] ]
[ a20  a21  a22  a23 ]             [ m[2]  m[6]  m[10] m[14] ]
[ a30  a31  a32  a33 ]             [ m[3]  m[7]  m[11] m[15] ]
```

首先计算 12 个二阶子式：

```
b00 = a00*a11 - a01*a10    b01 = a00*a12 - a02*a10
b02 = a00*a13 - a03*a10    b03 = a01*a12 - a02*a11
b04 = a01*a13 - a03*a11    b05 = a02*a13 - a03*a12
b06 = a20*a31 - a21*a30    b07 = a20*a32 - a22*a30
b08 = a20*a33 - a23*a30    b09 = a21*a32 - a22*a31
b10 = a21*a33 - a23*a31    b11 = a22*a33 - a23*a32
```

行列式：

```
det = b00*b11 - b01*b10 + b02*b09 + b03*b08 - b04*b07 + b05*b06
```

若 |det| < ε（浮点阈值），矩阵不可逆。

## 3. 代码实现

```typescript
export function inverse(m: Float32Array): Float32Array {
  const a00 = m[0], a01 = m[4], a02 = m[8], a03 = m[12];
  const a10 = m[1], a11 = m[5], a12 = m[9], a13 = m[13];
  const a20 = m[2], a21 = m[6], a22 = m[10], a23 = m[14];
  const a30 = m[3], a31 = m[7], a32 = m[11], a33 = m[15];

  // 12 个二阶子式
  const b00 = a00 * a11 - a01 * a10;
  const b01 = a00 * a12 - a02 * a10;
  const b02 = a00 * a13 - a03 * a10;
  const b03 = a01 * a12 - a02 * a11;
  const b04 = a01 * a13 - a03 * a11;
  const b05 = a02 * a13 - a03 * a12;
  const b06 = a20 * a31 - a21 * a30;
  const b07 = a20 * a32 - a22 * a30;
  const b08 = a20 * a33 - a23 * a30;
  const b09 = a21 * a32 - a22 * a31;
  const b10 = a21 * a33 - a23 * a31;
  const b11 = a22 * a33 - a23 * a32;

  // 行列式
  let det = b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06;
  if (Math.abs(det) < 1e-6) return new Float32Array(16); // 不可逆，返回零矩阵

  det = 1.0 / det;
  const out = new Float32Array(16);

  // 伴随矩阵转置填入（列主序）
  out[0] = (a11 * b11 - a12 * b10 + a13 * b09) * det;
  out[1] = (a12 * b08 - a10 * b11 - a13 * b07) * det;
  out[2] = (a10 * b10 - a11 * b08 + a13 * b06) * det;
  out[3] = (a11 * b07 - a10 * b09 - a12 * b06) * det;

  out[4] = (a02 * b10 - a03 * b09 - a00 * b11) * det;
  out[5] = (a00 * b11 - a02 * b08 + a03 * b07) * det;
  out[6] = (a01 * b08 - a00 * b10 - a03 * b06) * det;
  out[7] = (a00 * b09 - a01 * b07 + a02 * b06) * det;

  out[8] = (a31 * b05 - a32 * b04 + a33 * b03) * det;
  out[9] = (a32 * b02 - a30 * b05 - a33 * b01) * det;
  out[10] = (a30 * b04 - a31 * b02 + a33 * b00) * det;
  out[11] = (a31 * b01 - a30 * b03 - a32 * b00) * det;

  out[12] = (a22 * b04 - a23 * b03 - a21 * b05) * det;
  out[13] = (a23 * b01 - a20 * b04 + a22 * b02) * det;
  out[14] = (a20 * b05 - a21 * b01 - a22 * b00) * det;
  out[15] = (a21 * b03 - a20 * b02 + a23 * b00) * det;

  return out;
}
```

**浮点阈值说明**：示例中使用 `1e-6`，实际工程中可根据精度需求调整（Float32 通常取 `1e-6`）。

## 4. 本章速记

1. **核心性质**：M · M^(-1) = I，逆矩阵撤销原变换。
2. **可逆条件**：det(M) ≠ 0，趋近 0 时不可逆。
3. **优化技巧**：纯旋转正交矩阵可用转置替代完整求逆（M^(-1) = M^T）。
4. **主要用途**：坐标反向变换、视图矩阵推导、空间转换还原。
