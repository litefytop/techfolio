---
title: "第八章：STL 格式扩展"
slug: "di-ba-zhang-stl-ge-shi-kuo-zhan"
date: 2026-07-14
updated: 2026-07-17
category: "开发日志"
section: "点云开发手册"
source: "https://zcnbjk09hu9v.feishu.cn/wiki/LWLowBzAziY05ZkA9zpcaKfDnLf"
source_token: "FrKida832oAl07xh8AXcruqinif"
order: 0
description: "扩展工具支持 STL 格式的读取与展示。"
---
## 本章目标

扩展工具支持 STL 格式的读取与展示。

## 什么是 STL

STL（Stereolithography）是 3D 打印行业的标准格式，存储三维模型的三角形网格数据。

| 特点 | 说明 |
|-|-|
| 用途 | 3D 打印切片软件的输入格式 |
| 内容 | 三角面片（三角形网格） |
| 存储 | 每个三角形存法线 + 3 个顶点坐标 |
| 精度 | 单精度浮点数（float32） |

**STL vs PCD**：

| 维度 | PCD | STL |
|-|-|-|
| 存储内容 | 点云（点列表） | 网格（三角形列表） |
| 数据结构 | 每个点存 x, y, z | 每个三角形存法线 + 3 顶点 |
| 应用场景 | 扫描、SLAM、检测 | 3D 打印、CAD |

## 文件结构

STL 有两种格式：**ASCII** 和 **二进制**。

**ASCII 格式**：

```
solid cube
  facet normal 0 0 -1
    outer loop
      vertex 0 0 0
      vertex 1 0 0
      vertex 1 1 0
    endloop
  endfacet
  facet normal 0 0 -1
    outer loop
      vertex 0 0 0
      vertex 1 1 0
      vertex 0 1 0
    endloop
  endfacet
endsolid cube
```

每个三角形包含：

- 法线方向（3 个 float）
- 3 个顶点坐标（每个 3 个 float）

**二进制格式**：

```
┌─────────────────────────────────────┐
│ 80 字节：文件头（通常全 0）          │
├─────────────────────────────────────┤
│ 4 字节：三角形总数（uint32）         │
├─────────────────────────────────────┤
│                                     │
│ 每个三角形（50 字节）：              │
│ ┌───────────────────────────────────┐│
│ │ 法线：12 字节（3 × float32）      ││
│ │ 顶点1：12 字节（3 × float32）     ││
│ │ 顶点2：12 字节（3 × float32）     ││
│ │ 顶点3：12 字节（3 × float32）     ││
│ │ 属性：2 字节（通常为 0）           ││
│ └───────────────────────────────────┘│
│                                     │
└─────────────────────────────────────┘
```

## 解析流程

```
步骤 1：读取文件头，判断格式
        → 检查是否以 "solid" 开头
        → 是 → ASCII 格式
        → 否 → 二进制格式

步骤 2（ASCII）：
        逐行读取，解析 facet normal → vertex → vertex → vertex
        提取所有三角形的顶点坐标

步骤 2（二进制）：
        跳过 80 字节头
        读取三角形总数（uint32）
        循环读取每个三角形（50 字节）
        提取法线和 3 个顶点

步骤 3：
        提取所有顶点（去重或保留）
        转换为 Three.js 可渲染的格式
```

## 读取后的处理

STL 读取后得到的是三角形网格，有两种使用方式：

**方式一：提取顶点列表（当作点云渲染）**

```
遍历所有三角形
  收集所有顶点坐标（不去重）
  得到点云列表 [x,y,z, x,y,z, ...]
  用 Points 渲染
```

**方式二：构建网格模型（显示实体）**

```
构建 BufferGeometry：
  收集所有顶点
  构建索引（每 3 个顶点组成一个三角形）
  用 Mesh 渲染（带光照效果）
```

## 伪代码

```
function parse_stl_ascii(data):
    text = decode_utf8(data)
    triangles = []

    for each line in text.lines():
        if line contains "vertex":
            numbers = extract_numbers(line)  // 提取 3 个数字
            triangles.push(numbers)

    return triangles_to_points(triangles)

function parse_stl_binary(data):
    // 跳过 80 字节头
    offset = 80

    // 读取三角形总数
    count = read_uint32(data, offset)
    offset += 4

    vertices = []

    for i in 0 to count:
        // 跳过法线（12 字节）
        offset += 12

        // 读取 3 个顶点
        for j in 0 to 3:
            x = read_float32(data, offset)
            y = read_float32(data, offset + 4)
            z = read_float32(data, offset + 8)
            offset += 12

            vertices.push(x, y, z)

        // 跳过属性（2 字节）
        offset += 2

    return vertices

function triangles_to_points(vertices):
    // 展平为 [x,y,z, x,y,z, ...]
    return vertices  // 已经是展平格式
```

## 渲染方式对比

| 方式 | 代码 | 适用场景 |
|-|-|-|
| Points（点云） | `new THREE.Points(geometry, material)` | 快速预览，展示顶点分布 |
| Mesh（实体） | `new THREE.Mesh(geometry, material)` | 显示完整模型，有光照效果 |

**Mesh 渲染示例**：

```javascript
// 构建索引（每 3 个顶点为一个三角形）
const indices = [];
for (let i = 0; i < vertexCount / 3; i++) {
    indices.push(i * 3, i * 3 + 1, i * 3 + 2);
}

const geometry = new THREE.BufferGeometry();
geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
geometry.setIndex(indices);
geometry.computeVertexNormals();

const material = new THREE.MeshStandardMaterial({
    color: 0x4fc3f7,
    flatShading: true,
    metalness: 0.1,
    roughness: 0.8,
});

const mesh = new THREE.Mesh(geometry, material);
scene.add(mesh);
```

## 验证标准

- [ ] 能正确解析 ASCII 格式 STL

- [ ] 能正确解析二进制格式 STL

- [ ] 提取的顶点能正确渲染为点云

- [ ] 提取的网格能正确渲染为实体模型

- [ ] 法线计算正确，光照效果正常
