---
title: "矩阵乘法（Matrix Multiplication）"
slug: "ju-zhen-cheng-fa"
date: 2026-06-25
updated: 2026-06-28
category: "开发日志"
section: "WebGPU 实战笔记"
source: "https://zcnbjk09hu9v.feishu.cn/wiki/EJzdwtdeoio7qWkKJRncI2pMnId"
source_token: "CwzDdu1i6os6r9xHB4Wcs4wonld"
order: 0
description: "单一 4×4 矩阵仅能表达单次变换（旋转、平移、缩放三选一）。"
---
## 1. 核心定义

单一 4×4 矩阵仅能表达单次变换（旋转、平移、缩放三选一）。图形学中物体往往需要叠加多次变换，若逐次对顶点执行矩阵乘法，GPU 开销巨大。

矩阵乘法的核心价值：**将多次变换预先合并为单个总变换矩阵**，顶点着色器仅需一次矩阵运算，大幅提升渲染效率。

**变换顺序规则**：设变换合并公式为 $C = A \cdot B$，对应顶点变换规则为 $V_{out} = A \cdot (B \cdot V)$，即**先执行 B，再执行 A**。矩阵乘法不满足交换律（$A \cdot B \neq B \cdot A$），顺序不可颠倒——例如“先旋转后平移”与“先平移后旋转”的最终位置完全不同。

## 2. 数学表达

**乘法通用公式**：

设 $C = A \cdot B$，且 $A, B, C$ 均为 4 阶方阵，结果矩阵任意位置元素：

$$C_{r,c} = \sum_{k=0}^{3} A_{r,k} \times B_{k,c}$$

计算规则：结果矩阵第 $r$ 行第 $c$ 列的值 = 左矩阵 $A$ 的第 $r$ 行 点乘 右矩阵 $B$ 的第 $c$ 列（对应位置相乘后累加）。

**实例演算**（以 $C_{0,0}$ 为例）：

$$C_{0,0} = A_{0,0}B_{0,0} + A_{0,1}B_{1,0} + A_{0,2}B_{2,0} + A_{0,3}B_{3,0}$$

**列主序存储映射**：

WebGPU 采用一维 `Float32Array` 列主序存储（先存第 1 列，再存第 2 列……），下标公式为：`索引 = 列号 × 4 + 行号`。

纸面矩阵记号与数组下标的映射关系：

- 左矩阵元素 $A_{r,k}$（第 $r$ 行、第 $k$ 列）→ `a[k * 4 + r]`
- 右矩阵元素 $B_{k,c}$（第 $k$ 行、第 $c$ 列）→ `b[c * 4 + k]`
- 结果矩阵元素 $C_{r,c}$（第 $r$ 行、第 $c$ 列）→ `out[c * 4 + r]`

**列主序逻辑视图**：

```
[ m[0]   m[4]   m[8]   m[12] ]  ← 行0
[ m[1]   m[5]   m[9]   m[13] ]  ← 行1
[ m[2]   m[6]   m[10]  m[14] ]  ← 行2
[ m[3]   m[7]   m[11]  m[15] ]  ← 行3
  列0     列1     列2     列3
```

## 3. 代码实现

```typescript
export function multiply(a: Float32Array, b: Float32Array): Float32Array {
  const out = new Float32Array(16);

  for (let col = 0; col < 4; col++) {
    for (let row = 0; row < 4; row++) {
      let sum = 0;
      for (let k = 0; k < 4; k++) {
        sum += a[k * 4 + row] * b[col * 4 + k];
      }
      out[col * 4 + row] = sum;
    }
  }

  return out;
}
```

**循环逻辑验证**（以 `row=0, col=0` 为例，`k` 从 0 到 3 逐项累加）：

- `k=0`：`a[0*4+0] * b[0*4+0]` → $A_{0,0}B_{0,0}$
- `k=1`：`a[1*4+0] * b[0*4+1]` → $A_{0,1}B_{1,0}$
- `k=2`：`a[2*4+0] * b[0*4+2]` → $A_{0,2}B_{2,0}$
- `k=3`：`a[3*4+0] * b[0*4+3]` → $A_{0,3}B_{3,0}$

完全匹配数学公式中的 $C_{0,0} = A_{0,0}B_{0,0} + A_{0,1}B_{1,0} + A_{0,2}B_{2,0} + A_{0,3}B_{3,0}$。

## 4. 工程价值

矩阵乘法是生成最终模型矩阵（Model Matrix）的核心操作，用于合并旋转、平移、缩放等多次变换。

**示例**：物体先平移、后旋转

```typescript
const rotateMat = rotationY(Math.PI / 4);
const translateMat = translation(2, 0, 0);

// 先执行平移（b），再执行旋转（a）
const modelMat = multiply(rotateMat, translateMat);
```

## 5. 本章速记

1. **数学规则**：左矩阵行向量 点乘 右矩阵列向量，累加得结果值。
2. **存储映射**：列主序仅改变数组取值下标（`索引 = 列号 × 4 + 行号`），不改变底层数学逻辑。
3. **变换顺序**：`multiply(A, B)` 表示先执行 B，再执行 A，不可颠倒。
4. **核心用途**：合并旋转、平移、缩放，生成模型矩阵（Model Matrix）。
