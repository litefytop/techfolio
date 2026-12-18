---
title: "第四章：体素滤波"
slug: "di-si-zhang-ti-su-lv-bo"
date: 2026-07-13
updated: 2026-07-16
category: "开发日志"
section: "点云开发手册"
source: "https://zcnbjk09hu9v.feishu.cn/wiki/CqZgweUyxiYXXhkEyAccYunYnVe"
source_token: "URMPdz4aZoboJWxpd7ucncYinIb"
order: 0
description: "对点云进行降采样，在保留整体形状特征的前提下，大幅减少点的数量。"
---
## 算法目标

对点云进行降采样，在保留整体形状特征的前提下，大幅减少点的数量。

**输入**：原始点云（数万到数百万个点）+ 体素大小（voxel_size）

**输出**：降采样后的点云

## 算法原理

将三维空间划分为边长为 `voxel_size` 的立方体网格（体素）。对每个体素，用该体素内所有点的**重心**（平均位置）代替原来的所有点。

```
┌────────────────────────────────────────────────────┐
│  ┌─────┬─────┬─────┐                            │
│  │  ●  │     │     │                            │
│  ├─────┼─────┼─────┤                            │
│  │     │ ●●  │     │                            │
│  ├─────┼─────┼─────┤                            │
│  │  ●  │  ●  │     │                            │
│  └─────┴─────┴─────┘                            │
│                                                   │
│  每个格子内的多个点 → 合并为 1 个重心点           │
│  （用 ● 表示原始点，用 ★ 表示重心）              │
└────────────────────────────────────────────────────┘
```

## 为什么用重心而不是随机选一个点？

| 方法 | 结果 | 说明 |
|-|-|-|
| 随机选一个点 | 点云分布不均匀，有空洞 | 随机性不可控 |
| 取重心（平均位置） | **点云均匀分布，保留结构** | 稳定、可复现 |

取重心可以平滑噪声，同时保证每个体素内只保留一个代表性点，分布均匀。

## 算法步骤

```
输入：
  points: 原始点云列表
  voxel_size: 体素大小

步骤 1：遍历所有点，为每个点计算所属的体素网格坐标
步骤 2：按网格坐标分组，收集同一网格内的所有点
步骤 3：对每个网格，计算所有点的重心（平均 x、平均 y、平均 z）
步骤 4：输出所有重心点

输出：
  降采样后的点云列表
```

## 步骤详解

### 步骤 1：计算体素网格坐标

对于每个点 (x, y, z)，计算其所属的体素网格坐标 (ix, iy, iz)：

```
// 性能优化：除法硬件开销大，用乘法替代可提升性能。
voxel_size = 0.1
inv_voxel_size = 1.0 / voxel_size

ix = floor(x * inv_voxel_size)
iy = floor(y * inv_voxel_size)
iz = floor(z * inv_voxel_size)

点 (0.12, 0.34, 0.56) → floor(0.12*10)=1, floor(0.34*10)=3, floor(0.56*10)=5
                      → 网格坐标 (1, 3, 5)
点 (0.19, 0.31, 0.59) → 网格坐标 (1, 3, 5) → 与上一个点在同一网格
点 (0.55, 0.22, 0.88) → 网格坐标 (5, 2, 8) → 不同网格
```

| voxel_size | 输出点数 | 效果 |
|-|-|-|
| 0.01 | \~原点数 | 几乎无变化 |
| 0.05 | 中等 | 细节保留较好 |
| 0.1 | 较少 | 结构保留，细节减少 |
| 0.5 | 很少 | 仅保留大致形状 |

### 步骤 2：按网格坐标分组

使用字典（哈希表）：

- **键（Key）**：网格坐标 (ix, iy, iz)
- **值（Value）**：该网格内所有点的坐标累加和 + 点的数量

```
字典结构：
  Key: (ix, iy, iz)
  Value: {
    sum_x: 该网格内所有点的 x 之和
    sum_y: 该网格内所有点的 y 之和
    sum_z: 该网格内所有点的 z 之和
    count: 该网格内的点数
  }
```

### 步骤 3：计算重心

遍历字典中的每个网格，计算该网格的重心：

```
重心 x = sum_x / count
重心 y = sum_y / count
重心 z = sum_z / count
```

该重心就是降采样后的点。

### 步骤 4：输出

将所有网格的重心点收集为列表，即为降采样后的点云。

## 伪代码

```
function voxel_filter(points, voxel_size):
    if voxel_size <= 0:
        return points  // 体素大小无效，返回原始点云
    
    map = {}  // 空字典，键为网格坐标，值为累加器
    
    for each point in points:
        ix = floor(point.x / voxel_size)
        iy = floor(point.y / voxel_size)
        iz = floor(point.z / voxel_size)
        key = (ix, iy, iz)
        
        if key not in map:
            map[key] = { sum_x: 0, sum_y: 0, sum_z: 0, count: 0 }
        
        map[key].sum_x += point.x
        map[key].sum_y += point.y
        map[key].sum_z += point.z
        map[key].count += 1
    
    result = []
    for each key, acc in map:
        centroid = Point3D(
            x: acc.sum_x / acc.count,
            y: acc.sum_y / acc.count,
            z: acc.sum_z / acc.count
        )
        result.push(centroid)
    
    return result
```
