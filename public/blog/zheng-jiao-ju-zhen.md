---
title: "正交矩阵（Orthogonal Matrix）"
slug: "zheng-jiao-ju-zhen"
date: 2026-06-28
updated: 2026-06-28
category: "开发日志"
section: "WebGPU 实战笔记"
source: "https://zcnbjk09hu9v.feishu.cn/wiki/MinZw0MNUiVQqdklqH1ceuV3nWc"
source_token: "LYhadbvu7orm6Wx8u22c4iVgnHd"
order: 0
description: "若一个 $n$ 阶实方阵 $Q$ 满足 $Q^T \cdot Q = I$（即矩阵乘以其转置等于单位矩阵），则称 $Q$ 为正交矩阵。"
---
## 1. 核心定义

若一个 $n$ 阶实方阵 $Q$ 满足 $Q^T \cdot Q = I$（即矩阵乘以其转置等于单位矩阵），则称 $Q$ 为正交矩阵。

正交矩阵描述的变换具有刚体属性：保持向量长度不变、保持向量间夹角不变。其列向量（或行向量）构成一组标准正交基——两两垂直且模长均为 1。

## 2. 数学表达

**判定条件（任意阶通用）**：

1. 每一列（或每一行）向量的模长平方等于 1；
2. 任意两列（或两行）向量的点积等于 0；
3. 行列式 $\det(Q) = \pm 1$：

   - $+1$ 为旋转矩阵（无翻转）
   - $-1$ 为镜像/反射矩阵（存在翻转）

## 3. 代码实现

以下函数校验 4×4 矩阵的左上角 3×3 子块是否为正交矩阵（图形学中 4×4 仿射矩阵因包含平移分量，整体不满足正交性，需单独提取旋转/缩放部分校验）：

```typescript
function isOrthogonal3x3(mat: Float32Array, epsilon: number = 1e-6): boolean {
    const c0 = [mat[0], mat[1], mat[2]];
    const c1 = [mat[4], mat[5], mat[6]];
    const c2 = [mat[8], mat[9], mat[10]];

    const len0 = Math.sqrt(c0[0]**2 + c0[1]**2 + c0[2]**2);
    const len1 = Math.sqrt(c1[0]**2 + c1[1]**2 + c1[2]**2);
    const len2 = Math.sqrt(c2[0]**2 + c2[1]**2 + c2[2]**2);
    if (Math.abs(len0 - 1) > epsilon ||
        Math.abs(len1 - 1) > epsilon ||
        Math.abs(len2 - 1) > epsilon) {
        return false;
    }

    const dot01 = c0[0]*c1[0] + c0[1]*c1[1] + c0[2]*c1[2];
    const dot02 = c0[0]*c2[0] + c0[1]*c2[1] + c0[2]*c2[2];
    const dot12 = c1[0]*c2[0] + c1[1]*c2[1] + c1[2]*c2[2];
    if (Math.abs(dot01) > epsilon ||
        Math.abs(dot02) > epsilon ||
        Math.abs(dot12) > epsilon) {
        return false;
    }

    return true;
}
```

**浮点精度处理**：工程中需用阈值判定（而非严格等于）：

- Float32：阈值 $10^{-6}$
- Float64：阈值 $10^{-9}$

## 4. 核心推论（工程价值）

由定义可直接推出：

$$Q^{-1} = Q^T$$

求逆等价于转置，这一性质使得纯旋转正交矩阵的求逆操作退化为转置操作，避免调用复杂的通用求逆函数，在图形学中具有重要工程价值。

## 5. 本章速记

1. **核心性质**：$Q^T \cdot Q = I$，且 $Q^{-1} = Q^T$。
2. **行列式区分**：$+1$ 为旋转（无翻转），$-1$ 为镜像（有翻转）。
3. **图形学注意**：4×4 仿射矩阵因含平移分量，校验正交性时只取左上角 3×3 子块；浮点比较必须加容差阈值。
