---
title: "第一章：PCD 文件结构"
slug: "di-yi-zhang-pcd-wen-jian-jie-gou"
date: 2026-07-03
updated: 2026-07-13
category: "开发日志"
section: "点云开发手册"
source: "https://zcnbjk09hu9v.feishu.cn/wiki/YF0bwkCJciw7Gik7FigcY1BXnGQ"
source_token: "RGPPdvpelofHtmxBKnRcV3w6nde"
order: 0
description: "PCD 文件由两部分组成："
---
PCD 文件由两部分组成：

1. **文件头（Header）** ：ASCII 文本，位于文件开头，描述点云的结构
2. **数据体（Data）** ：紧跟在 Header 之后，存储实际的点云数据

```
┌─────────────────────────────────┐
│ # .PCD v0.7 ...                 │  ← Header（ASCII 文本）
│ VERSION 0.7                     │
│ FIELDS x y z                    │
│ SIZE 4 4 4                      │
│ TYPE F F F                      │
│ COUNT 1 1 1                     │
│ WIDTH 1000                      │
│ HEIGHT 1                        │
│ VIEWPOINT 0 0 0 1 0 0 0        │
│ POINTS 1000                     │
│ DATA ascii                      │
├─────────────────────────────────┤
│ 1.0 2.0 3.0                    │  ← Data（ASCII 或二进制）
│ 4.0 5.0 6.0                    │
│ ...                             │
└─────────────────────────────────┘
```

## Header 字段

| 字段 | 必填 | 说明 |
|-|-|-|
| `VERSION` | ✅ | PCD 版本号，通常为 0.7 |
| `FIELDS` | ✅ | 字段名列表，空格分隔，至少包含 x y z |
| `SIZE` | ✅ | 每个字段的字节数，与 FIELDS 一一对应 |
| `TYPE` | ✅ | 每个字段的数据类型代码，与 FIELDS 一一对应 |
| `COUNT` | ✅ | 每个字段的元素个数，与 FIELDS 一一对应 |
| `WIDTH` | ✅ | 点云宽度。无序点云 = 点数；有序点云 = 每行点数 |
| `HEIGHT` | ✅ | 点云高度。无序点云 = 1；有序点云 = 行数 |
| `VIEWPOINT` | ❌ | 视点信息：`tx ty tz qw qx qy qz`，默认为 `0 0 0 1 0 0 0` |
| `POINTS` | ❌ | 总点数。如缺失，由 `WIDTH × HEIGHT` 计算 |
| `DATA` | ✅ | 数据格式：`ascii` 或 `binary` |

## 数据类型代码

| 代码 | 含义 | 字节数 |
|-|-|-|
| `I` | int8 | 1 |
| `U` | uint8 | 1 |
| `S` | int16 | 2 |
| `T` | uint16 | 2 |
| `J` | int32 | 4 |
| `L` | uint32 | 4 |
| `F` | float32 | 4 |
| `D` | float64 | 8 |

## 数据格式

PCD 支持两种数据存储方式：

**ASCII 格式**（`DATA ascii`）：

- 每个点占一行
- 字段值用空格分隔
- 人类可读，便于调试
- 文件体积大，读写慢

**二进制格式**（`DATA binary`）：

- 每个点连续存储，无分隔符
- 按 Header 中定义的字段顺序和字节大小排列
- 人类不可读
- 文件体积小（约为 ASCII 的 1/3），读写快
- 字节序为小端序（Little Endian）

## 完整示例

一个包含 5 个点的 ASCII 格式 PCD 文件：

```
# .PCD v0.7 - Point Cloud Data file format
VERSION 0.7
FIELDS x y z
SIZE 4 4 4
TYPE F F F
COUNT 1 1 1
WIDTH 5
HEIGHT 1
VIEWPOINT 0 0 0 1 0 0 0
POINTS 5
DATA ascii
1.0 2.0 3.0
4.0 5.0 6.0
7.0 8.0 9.0
10.0 11.0 12.0
13.0 14.0 15.0
```

**Header 解析结果：**

```
FIELDS: x, y, z
SIZE: 4, 4, 4
TYPE: F, F, F
COUNT: 1, 1, 1
WIDTH: 5
HEIGHT: 1
POINTS: 5
DATA: ascii
```

**数据体共 5 个点：**

```
点 0: (1.0, 2.0, 3.0)
点 1: (4.0, 5.0, 6.0)
点 2: (7.0, 8.0, 9.0)
点 3: (10.0, 11.0, 12.0)
点 4: (13.0, 14.0, 15.0)
```

## 关键概念：有序与无序点云

PCD 通过 `WIDTH` 和 `HEIGHT` 区分有序和无序点云：

|  | 无序点云 | 有序点云 |
|-|-|-|
| 来源 | 激光雷达扫描、随机采样 | 深度相机（如 Kinect） |
| 组织形式 | 一维列表 | 二维图像矩阵 |
| `HEIGHT` | 1 | > 1 |
| `WIDTH` | 点数 | 每行点数（图像宽度） |
| 点间关系 | 无 | 有行列邻接关系 |
| 应用场景 | 大部分点云处理 | 图像处理算法复用、特征提取 |

有序点云的优势是可以利用像素邻域关系进行快速滤波、法线估计等操作。

## 关键概念：COUNT 与向量字段

COUNT 表示一个字段在数据体中占几个连续的位置。

- `COUNT = 1`：该字段占 1 个位置，是标量
- `COUNT = 3`：该字段占 3 个连续位置，是向量（如法线、颜色）

**示例：带法线的点云**

用 1 个字段表示法线向量：

```
FIELDS x y z normal
SIZE   4 4 4 4
TYPE   F F F F
COUNT  1 1 1 3
```

数据体中每个点排列为：

```
x, y, z, normal[0], normal[1], normal[2]
即：x, y, z, nx, ny, nz
```

或用 3 个独立字段分别表示法线的三个分量：

```
FIELDS x y z nx ny nz
SIZE   4 4 4 4 4 4
TYPE   F F F F F F
COUNT  1 1 1 1 1 1
```

数据体中每个点排列为：

```
x, y, z, nx, ny, nz
```

两种写法在数据体中的排列完全一样，区别在于 Header 的语义层面：

| 写法 | 语义 |
|-|-|
| `normal` 字段 + COUNT=3 | 法线是一个三维向量字段 |
| `nx, ny, nz` 各字段 + COUNT=1 | 法线是三个独立的标量字段 |

实际使用中，推荐用独立字段（COUNT=1）的方式，兼容性更好。
