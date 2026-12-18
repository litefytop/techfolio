---
title: "透视投影矩阵（Perspective Projection Matrix）"
slug: "tou-shi-tou-ying-ju-zhen"
date: 2026-06-26
updated: 2026-06-28
category: "开发日志"
section: "WebGPU 实战笔记"
source: "https://zcnbjk09hu9v.feishu.cn/wiki/WrOzwUfchiLMKQkgkxccsH6ln97"
source_token: "XDzMdd62SoO6CmxmVmjciUHNnhL"
order: 0
description: "透视投影矩阵用于将相机空间中的视锥体（View Frustum）映射到 WebGPU 的归一化设备坐标系（NDC）中。"
---
## 1. 核心定义

透视投影矩阵用于将相机空间中的视锥体（View Frustum）映射到 WebGPU 的归一化设备坐标系（NDC）中。基于**相似三角形几何原理**，产生**近大远小**、平行线向灭点汇聚的视觉效果，符合人眼观察世界的自然规律。

**与正交投影的区别**：正交投影无尺寸缩放，平行线始终保持平行；透视投影产生近大远小效果，平行线在远处汇聚于一点。

透视变换本身是**线性变换**（矩阵乘法），非线性的根源是顶点着色器输出裁剪空间坐标后，GPU 硬件自动执行的**透视除法**（`w` 分量归一化）。

## 2. 数学表达

**透视投影矩阵形态**（参数：`fovYRad`、`aspect`、`near`、`far`）：

```
[ f/aspect    0         0          0     ]
[   0         f         0          0     ]
[   0         0     far/(n-f)   f*n/(n-f) ]
[   0         0        -1          0     ]
```

其中 $f = \cot(\text{fovY}/2) = 1 / \tan(\text{fovY}/2)$。

**推导逻辑**：透视投影的本质是：

1. 将视锥体压缩为长方体（近裁剪面不变，远裁剪面缩放至近裁剪面大小）
2. 再按正交投影方式线性映射到 NDC

**关键机制：透视除法**

顶点与矩阵相乘后，输出齐次坐标 $(X_{out}, Y_{out}, Z_{out}, W_{out})$。GPU 固定管线自动执行透视除法：

$$X_{ndc} = \frac{X_{out}}{W_{out}},\quadY_{ndc} = \frac{Y_{out}}{W_{out}},\quadZ_{ndc} = \frac{Z_{out}}{W_{out}}$$

标准透视矩阵中 $m[11] = -1$，代入 $w_{in} = 1$ 得：

$$W_{out} = -Z_{in}$$

即：顶点距离相机越远（$|Z_{in}|$ 越大），分母越大，屏幕成像尺寸越小，天然实现近大远小。

**Z 轴深度映射**（WebGPU 规范 $[0, 1]$）：

设 $Z_{out} = A \cdot Z_{in} + B$，透视除法后：

$$Z_{ndc} = \frac{A \cdot Z_{in} + B}{-Z_{in}}$$

边界约束：

- $Z_{in} = -near \Rightarrow Z_{ndc} = 0$
- $Z_{in} = -far \Rightarrow Z_{ndc} = 1$

联立解得：

$$A = \frac{far}{near - far},\quad B = \frac{far \cdot near}{near - far}$$

**列主序数组下标映射**：

```
[  m[0]   m[4]   m[8]   m[12] ]      [  f/aspect   0       0        0     ]
[  m[1]   m[5]   m[9]   m[13] ]  =   [   0         f       0        0     ]
[  m[2]   m[6]   m[10]  m[14] ]      [   0         0     far/(n-f)  f*n/(n-f) ]
[  m[3]   m[7]   m[11]  m[15] ]      [   0         0       -1        0     ]
```

## 3. 代码实现

```typescript
export type Mat4 = Float32Array;

/**
 * 生成 4×4 列主序透视投影矩阵
 * @param fovYRad 垂直视场角（弧度）
 * @param aspect  画布宽高比（width / height）
 * @param near    近裁剪面（必须 > 0）
 * @param far     远裁剪面（必须 > near）
 * @returns Mat4 列主序透视投影矩阵
 */
export function perspective(
  fovYRad: number,
  aspect: number,
  near: number,
  far: number
): Mat4 {
  const f = 1 / Math.tan(fovYRad / 2);
  const nf = 1 / (near - far);

  const m = new Float32Array(16);

  // 列主序赋值：index = 列 × 4 + 行
  m[0] = f / aspect;          // X 轴缩放（宽高比修正）
  m[5] = f;                   // Y 轴缩放（由 FOV 决定）
  m[10] = far * nf;           // Z 轴缩放
  m[11] = -1;                 // 透视核心：生成 W_out = -Z_in
  m[14] = far * near * nf;    // Z 轴偏移

  return m;
}
```

**浮点精度处理**：与正交投影一致，入参需满足 `far > near > 0`，当 `far - near` 过小时深度精度会急剧下降，工程中需根据场景范围合理设置近远平面，避免深度冲突（Z-fighting）。

## 4. 工程价值

- **三维场景渲染**：产生近大远小效果，符合人眼观察习惯，是 3D 游戏、影视、仿真应用的标准投影方式。
- **视野控制**：通过 `fovYRad` 控制视野范围（广角/长焦），通过 `aspect` 自适应屏幕宽高比。
- **深度冲突优化**：透视投影的深度映射为非线性，近处精度高、远处精度低，有效减少了远处物体的 Z-fighting 现象。

## 5. 本章速记

1. **核心机制**：`m[11] = -1` 生成 $W_{out} = -Z_{in}$，透视除法产生近大远小。
2. **缩放系数**：Y 轴由 `fovYRad` 控制，X 轴再除以 `aspect` 修正宽高比。
3. **深度映射**：$Z_{ndc} = (A \cdot Z_{in} + B) / (-Z_{in})$，非线性存储，近处精度高。
4. **入参约束**：$far > near > 0$，非法参数导致除零或画面错乱。
5. **与正交投影的区别**：透视投影模拟人眼视觉效果（近大远小），正交投影用于 2D/UI/工程视图（无透视畸变）。
