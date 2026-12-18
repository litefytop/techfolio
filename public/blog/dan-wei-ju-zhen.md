---
title: "单位矩阵（Identity Matrix）"
slug: "dan-wei-ju-zhen"
date: 2026-06-27
updated: 2026-06-28
category: "开发日志"
section: "WebGPU 实战笔记"
source: "https://zcnbjk09hu9v.feishu.cn/wiki/NE0MweVaYitWZGk43amcw1Wmnje"
source_token: "NncvdYt5NoMVDUxfeqLcZm0Mnmg"
order: 0
description: "单位矩阵是矩阵运算中的“单位元”，好比数字运算中的 1——任何矩阵乘以它都不变。"
---
## 1. 核心定义

单位矩阵是矩阵运算中的“单位元”，好比数字运算中的 1——任何矩阵乘以它都不变。在图形学中，它代表变换的初始状态，是所有复合变换矩阵的初始化起点。

## 2. 数学表达

4×4 单位矩阵的标准形态：主对角线元素全为 **1**，其余元素全为 **0**。

```
[ 1  0  0  0 ]
[ 0  1  0  0 ]
[ 0  0  1  0 ]
[ 0  0  0  1 ]
```

**数学恒等式**（对于任意同阶矩阵 $M$）：

- $M \cdot I = M$
- $I \cdot M = M$

## 3. 代码实现

图形 API（WebGL/WebGPU）要求**列主序**存储（先填第 1 列，再填第 2 列，依此类推）：

```typescript
export function identity(): Float32Array {
  return new Float32Array([
    1, 0, 0, 0, // 第 1 列（数组下标 0~3）
    0, 1, 0, 0, // 第 2 列（数组下标 4~7）
    0, 0, 1, 0, // 第 3 列（数组下标 8~11）
    0, 0, 0, 1  // 第 4 列（数组下标 12~15）
  ]);
}
```

**列主序数组下标与矩阵位置的映射关系**：索引 = 列号 × 4 + 行号

```
[ m[0]  m[4]  m[8]  m[12] ]
[ m[1]  m[5]  m[9]  m[13] ]
[ m[2]  m[6]  m[10] m[14] ]
[ m[3]  m[7]  m[11] m[15] ]
```

## 4. 本章速记

1. **视觉特征**：主对角线全是 1，其余全是 0。
2. **数学性质**：与任意同阶矩阵相乘，结果不变。
3. **基准用法**：所有复合变换矩阵的初始化起点。
