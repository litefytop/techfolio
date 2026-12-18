---
title: "视图矩阵（LookAt Matrix）"
slug: "shi-tu-ju-zhen"
date: 2026-06-27
updated: 2026-06-28
category: "开发日志"
section: "WebGPU 实战笔记"
source: "https://zcnbjk09hu9v.feishu.cn/wiki/PYZBwiFxBiomTxkXZ7Mc4jWQn6c"
source_token: "Eyi4d0oFmoLjwmx2TnNcNp1jnJe"
order: 0
description: "视图矩阵用于将世界空间中的顶点坐标转换到相机空间。"
---
## 1. 核心定义

视图矩阵用于将**世界空间**中的顶点坐标转换到**相机空间**。它等价于反向移动和旋转整个世界来模拟相机的摆放位置，是渲染管线中连接模型变换与投影变换的关键桥梁。

**核心机制**：视图矩阵由两步变换合成——先将相机移回原点（反向平移），再将世界旋转使相机坐标系对齐标准坐标轴（反向旋转）。最终得到 $View = R \cdot T$ 的复合变换。

**依赖的前置知识**：平移矩阵、旋转矩阵、正交矩阵、矩阵乘法。视图矩阵的左上角 $3\times3$ 部分由 right、upReal、forward 三个向量构成，它们两两垂直且模长为 1，因此是一个正交矩阵，其逆矩阵等于转置。

**坐标系规范**：WebGPU 相机默认看向 $-Z$ 轴，上方向为 $+Y$ 轴。

## 2. 数学表达

**预备知识：normalize 归一化函数**

在构建相机坐标系之前，先明确 normalize 的含义。它的作用是把一个向量**方向保持不变，但长度变成 1**。

对于一个向量 $\vec{v} = (x, y, z)$，其模长（长度）为：

$$|\vec{v}| = \sqrt{x^2 + y^2 + z^2}$$

normalize 的运算是向量除以它的模长：

$$\text{normalize}(\vec{v}) = \frac{\vec{v}}{|\vec{v}|} =\left( \frac{x}{|\vec{v}|}, \frac{y}{|\vec{v}|}, \frac{z}{|\vec{v}|} \right)$$

在代码中，它等价于：

```typescript
function normalize(v: [number, number, number]): [number, number, number] {
  const len = Math.hypot(v[0], v[1], v[2]);
  return [v[0] / len, v[1] / len, v[2] / len];
}
```

**为什么必须归一化？**

因为 forward、right、upReal 最终要作为**旋转矩阵的基向量**。旋转矩阵要求三个轴必须是**标准正交基**——两两垂直且**长度精确等于 1**。

- 如果不做 normalize，eye - target 的长度取决于相机到目标的距离，会导致矩阵不仅旋转，还附带缩放效果，视图变换就错了。
- 叉乘 up × forward 得到的向量长度取决于夹角，归一化后才能精确代表“单位长度 1”的右方向。

因此，normalize 保证了 LookAt 矩阵的左上角 $3\times3$ 部分精确满足**正交矩阵**的条件（每个向量模长为 1），从而保证视图变换只旋转和平移，不产生畸变。

---

**Step 1：构建相机的局部坐标系**

我们无法直接用一个矩阵把“任意朝向的相机”变到标准轴，所以要先在数学上描述这个相机的朝向。这需要三个互相垂直的单位向量，它们定义了相机自身的“前、右、上”：

1. **计算视线向量 forward（相机局部 $-Z$ 轴）**：$\text{forward} = \text{normalize}(\text{eye} - \text{target})$从目标点指向相机位置的方向，即相机“看出去”的反方向，对应相机局部 $-Z$ 轴。
2. **计算右向量 right（相机局部 $+X$ 轴）**：$\text{right} = \text{normalize}(\text{up} \times \text{forward})$叉积生成同时垂直于 up 和 forward 的向量，指向相机右侧。叉积的结果天然精确垂直，即使 up 和 forward 不垂直也不影响 right 的精度。
3. **计算真实上向量 upReal（相机局部 $+Y$ 轴）**：$\text{upReal} = \text{normalize}(\text{forward} \times \text{right})$用已知精确垂直的 forward 和 right 再次叉乘，生成同时垂直于两者的向量，即相机精确的 $+Y$ 轴。这一步确保三轴两两垂直，比直接用用户传入的 up 更可靠。

> 三个轴向的计算有严格的依赖关系，必须按 Z → X → Y 的顺序逐步推导，因为 X 轴（right）依赖 Z 轴（forward），Y 轴（upReal）依赖 Z 轴和 X 轴。但最终填入矩阵时，行顺序依然按标准的 X → Y → Z 排列（对应输出坐标 $X, Y, Z$）。计算顺序 ≠ 矩阵行顺序，两者独立。

---

**Step 2：构建旋转矩阵 R**

将三个基向量填入旋转矩阵：

$$R =\begin{bmatrix}\text{right}.x & \text{right}.y & \text{right}.z & 0 \\\text{upReal}.x & \text{upReal}.y & \text{upReal}.z & 0 \\\text{forward}.x & \text{forward}.y & \text{forward}.z & 0 \\0 & 0 & 0 & 1\end{bmatrix}$$

**为什么这样填？** 这个矩阵的作用是将**世界坐标**转换到**相机局部坐标**。矩阵的每一行分别是相机局部坐标系的三个基向量（right、upReal、forward），与任意世界坐标点做点积，得到的三个数值就是该点在相机局部坐标系下的坐标值。

---

**Step 3：构建平移矩阵 T**

$$T =\begin{bmatrix}1 & 0 & 0 & -\text{eye}.x \\0 & 1 & 0 & -\text{eye}.y \\0 & 0 & 1 & -\text{eye}.z \\0 & 0 & 0 & 1\end{bmatrix}$$

平移矩阵将相机位置移回原点。注意方向是**反向平移**（减去相机位置）。

---

**Step 4：合并得到视图矩阵**

$$View = R \cdot T$$

展开为最终形式（简写）：

$$\begin{bmatrix}r_x & u_x & f_x & -(\mathbf{r} \cdot \mathbf{eye}) \\r_y & u_y & f_y & -(\mathbf{u} \cdot \mathbf{eye}) \\r_z & u_z & f_z & -(\mathbf{f} \cdot \mathbf{eye}) \\0 & 0 & 0 & 1\end{bmatrix}$$

其中 $\mathbf{r} \cdot \mathbf{eye}$ 表示右向量与相机位置的点积。

**列主序数组下标映射**：

```
[  m[0]   m[4]   m[8]   m[12] ]      [  r.x    u.x    f.x   -(r·eye) ]
[  m[1]   m[5]   m[9]   m[13] ]  =   [  r.y    u.y    f.y   -(u·eye) ]
[  m[2]   m[6]   m[10]  m[14] ]      [  r.z    u.z    f.z   -(f·eye) ]
[  m[3]   m[7]   m[11]  m[15] ]      [  0      0      0       1      ]
```

**关键观察**：

- 左上角 $3\times3$ 部分由 right、upReal、forward 构成，是一个正交矩阵（$\det = +1$，纯旋转，无镜像翻转）。
- 第四列存储平移偏移量，其计算方式是：**负的「相机位置 · 对应坐标轴单位向量」**。
- 由于第四列的存在，整个 $4\times4$ 视图矩阵**不满足正交定义**（无法用转置替代求逆）。

## 3. 代码实现

```typescript
export type Mat4 = Float32Array;

/**
 * 生成 4×4 列主序 LookAt 视图矩阵
 * @param eyeX    相机位置 X
 * @param eyeY    相机位置 Y
 * @param eyeZ    相机位置 Z
 * @param targetX 目标点 X
 * @param targetY 目标点 Y
 * @param targetZ 目标点 Z
 * @param upX     世界上向量 X（通常为 0）
 * @param upY     世界上向量 Y（通常为 1）
 * @param upZ     世界上向量 Z（通常为 0）
 * @returns Mat4 列主序视图矩阵
 */
export function lookAt(
  eyeX: number,
  eyeY: number,
  eyeZ: number,
  targetX: number,
  targetY: number,
  targetZ: number,
  upX: number,
  upY: number,
  upZ: number
): Mat4 {
  // 1. 计算 forward（相机指向目标）
  let fx = eyeX - targetX;
  let fy = eyeY - targetY;
  let fz = eyeZ - targetZ;
  let len = Math.hypot(fx, fy, fz);
  const f = [fx / len, fy / len, fz / len];

  // 2. 计算 right（up × forward）
  let rx = upY * f[2] - upZ * f[1];
  let ry = upZ * f[0] - upX * f[2];
  let rz = upX * f[1] - upY * f[0];
  len = Math.hypot(rx, ry, rz);
  const r = [rx / len, ry / len, rz / len];

  // 3. 计算 real up（forward × right）
  const ux = f[1] * r[2] - f[2] * r[1];
  const uy = f[2] * r[0] - f[0] * r[2];
  const uz = f[0] * r[1] - f[1] * r[0];

  const m = new Float32Array(16);

  // 列主序：先填旋转部分，再填平移部分
  m[0] = r[0];  m[4] = ux;   m[8] = f[0];  // 列0行0, 列1行0, 列2行0
  m[1] = r[1];  m[5] = uy;   m[9] = f[1];  // 列0行1, 列1行1, 列2行1
  m[2] = r[2];  m[6] = uz;   m[10] = f[2]; // 列0行2, 列1行2, 列2行2

  // 平移偏移量：-(eye · axis)
  m[12] = -(r[0] * eyeX + r[1] * eyeY + r[2] * eyeZ);
  m[13] = -(ux * eyeX + uy * eyeY + uz * eyeZ);
  m[14] = -(f[0] * eyeX + f[1] * eyeY + f[2] * eyeZ);

  m[3] = 0;  m[7] = 0;  m[11] = 0;  m[15] = 1;

  return m;
}
```

## 4. 工程价值

- **相机系统基础**：LookAt 是 3D 渲染器中实现自由视角控制的核心工具。
- **与投影矩阵配合**：视图矩阵与透视/正交投影矩阵相乘得到 VP 矩阵，是渲染管线中必不可少的环节。
- **正交基构建**：展示了如何通过叉乘在任意视角下构建局部坐标系（right、upReal、forward），可复用于其他需要局部坐标系的场景。
- **矩阵求逆的捷径**：由于旋转部分是正交矩阵，如果需要从相机空间反向变换回世界空间，可直接对旋转部分取转置，避免了复杂的通用求逆运算。

## 5. 本章速记

1. **核心构成**：$View = R \cdot T$，由反向平移和反向旋转合并而成。
2. **左上角 3×3**：由三个正交单位向量构成，属于旋转矩阵（$\det = +1$），其逆等于转置。
3. **第四列**：存储平移偏移量，计算方式为 $-(\text{axis} \cdot \text{eye})$。
4. **入参约束**：eye 与 target 不能重合（否则 forward 为零向量）；up 不能与 forward 平行（否则 right 叉乘为零）。
5. **用途**：世界空间 → 相机空间的转换矩阵，与投影矩阵搭配构成完整渲染管线。
