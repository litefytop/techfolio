---
title: "矩阵转置（Matrix Transpose）"
slug: "ju-zhen-zhuan-zhi"
date: 2026-06-27
updated: 2026-06-28
category: "开发日志"
section: "WebGPU 实战笔记"
source: "https://zcnbjk09hu9v.feishu.cn/wiki/EA90wqO5fiI1Nik9A54cdcB5nsf"
source_token: "Q9azd5o3ko83ZFxW6OpczKrtnic"
order: 0
description: "转置操作交换矩阵的行与列。"
---
## 1. 核心定义

转置操作交换矩阵的**行**与**列**。

对于原矩阵 $M$ 中位于第 $i$ 行、第 $j$ 列的元素，转置后新矩阵 $T$ 的位置满足：

$$T[j][i] = M[i][j]$$

即：原矩阵的第 $i$ 行变成新矩阵的第 $i$ 列，第 $j$ 列变成新矩阵的第 $j$ 行。

## 2. 数学表达

**列主序数组中的下标映射**

图形 API（WebGPU/WebGL）采用**列主序**数组存储（先存第 1 列，再存第 2 列，依此类推）。

以下展示原矩阵（左）与转置后矩阵（右）的数组下标变化规律：

**原矩阵（列主序逻辑视图）**

```
[ m[0]   m[4]   m[8]   m[12] ]
[ m[1]   m[5]   m[9]   m[13] ]
[ m[2]   m[6]   m[10]  m[14] ]
[ m[3]   m[7]   m[11]  m[15] ]
```

**转置后（行列互换）**

```
[ m[0]   m[1]   m[2]   m[3]  ]
[ m[4]   m[5]   m[6]   m[7]  ]
[ m[8]   m[9]   m[10]  m[11] ]
[ m[12]  m[13]  m[14]  m[15] ]
```

## 3. 代码实现

```typescript
export function transpose(m: Float32Array): Float32Array {
  const out = new Float32Array(16);
  // 按列主序交换行列下标
  out[0] = m[0]; out[1] = m[4]; out[2] = m[8];  out[3] = m[12];
  out[4] = m[1]; out[5] = m[5]; out[6] = m[9];  out[7] = m[13];
  out[8] = m[2]; out[9] = m[6]; out[10] = m[10]; out[11] = m[14];
  out[12] = m[3]; out[13] = m[7]; out[14] = m[11]; out[15] = m[15];
  return out;
}
```

## 4. 本章速记

1. **操作本质**：交换矩阵的行与列（$T[j][i] = M[i][j]$）。
2. **无副作用**：返回全新 `Float32Array`，不修改原始矩阵。
3. **纯内存操作**：仅涉及数组下标重排，不含浮点乘除运算。
