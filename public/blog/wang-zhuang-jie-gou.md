---
title: "网状结构"
slug: "wang-zhuang-jie-gou"
date: 2026-08-08
updated: 2026-08-08
category: "数据结构与算法"
section: "数据结构与算法"
source: "https://zcnbjk09hu9v.feishu.cn/wiki/NljKws8KPi5bYkkNhU2cDBPxnJd"
source_token: "CgtcdgmKQoX1eOx80AocrED7n3f"
order: 0
description: "图是一种多对多的网状结构。"
---
图是一种多对多的网状结构。由顶点（Vertex）和边（Edge）组成，节点之间可以任意相连，可以形成闭环。

**树是图的特例**：树是连通且无环的图，而图不要求连通，允许有环。

## 一、核心概念

**有向图 vs 无向图**：

- 有向图：A→B 表示 A 能到 B，B 不一定能到 A
- 无向图：A—B 表示 A 和 B 互通

**带权图**：边上有数值（距离、成本、时间）

**环**：从一个节点出发，能绕一圈回到自己。树里没有环，图里可以有。

## 二、存储方式：邻接表

邻接表是图最常用的存储方式，本质是一个字典/对象，每个节点后面挂一个列表，存它直接相连的邻居。

```
A → B → C
B → A → D
C → A
D → B
```

含义：A 能到达 B 和 C，B 能到达 A 和 D，以此类推。

只存实际存在的边，节省内存。大多数业务场景（社交网络、工作流、知识图谱）都用邻接表。

## 三、图的遍历

和树一样，分 DFS 和 BFS。

**关键区别**：图有环，遍历时**必须标记已访问的节点**，否则会无限循环。

**DFS（深度优先）**：用栈，一路往下走，走不通了再回退。

```
dfs(起点):
    stack = [起点]
    visited = 空集合
    
    while stack 不为空:
        node = stack.pop()
        if node 已经在 visited 里:
            跳过
        visited.add(node)
        处理 node
        for neighbor in node的邻居:
            if neighbor 不在 visited 里:
                stack.append(neighbor)
```

**BFS（广度优先）**：用队列，先访问起点，再访问起点的所有邻居，再访问邻居的邻居，按层推进。

```
bfs(起点):
    queue = [起点]
    visited = 空集合
    
    while queue 不为空:
        node = queue.pop(0)
        if node 已经在 visited 里:
            跳过
        visited.add(node)
        处理 node
        for neighbor in node的邻居:
            if neighbor 不在 visited 里:
                queue.append(neighbor)
```

**visited 的作用**：记录已经走过的节点，遇到就跳过，避免死循环。

## 四、实战

- **路径搜索**：导航软件找最短路线，社交网络找两人之间的最短关系链
- **知识图谱**：实体（人、公司、产品）作为节点，关系作为边，查询关联信息
- **依赖分析**：编译系统分析模块依赖，包管理器处理版本冲突
- **工作流编排**：Agent 的工具调用、状态流转、条件分支，本质是在有向图上做遍历
