---
title: "Dijkstra 最短路径"
slug: "dijkstra"
date: 2026-12-24
updated: 2026-12-24
category: "数据结构与算法"
section: "数据结构与算法"
order: 0
description: "Dijkstra 算法每轮从未锁定节点里选 dist 最小的并锁定，再用它松弛邻居的估计距离；边权非负时结果一定正确。朴素实现 O(V²)，优先队列优化后 O((V + E) log V)。"
---
Dijkstra 算法解决的是带权图上的单源最短路径问题：给定起点 `s` 和每条边的非负权重，求 `s` 到其它所有节点的最短距离。它把「贪心」和「松弛」结合在一起，是路由协议、地图导航等领域最基础的算法之一。

> 算法可视化：[Dijkstra 最短路径可视化](/lab/dijkstra/) —— `dist` 数组、已锁定节点、逐条边松弛与最短路树都能一步一步看。

## 核心思想

维护每个节点的估计距离 `dist[v]`，初始 `dist[s] = 0`，其余为无穷大 `∞`。每轮执行两步：

1. **选点**：从未锁定的节点里选出 `dist` 最小的 `u`，把它锁定（此时 `dist[u]` 已经是最终最短路）；
2. **松弛**：遍历 `u` 的每个邻居 `v`，如果 `dist[u] + w(u, v) < dist[v]`，就更新 `dist[v] = dist[u] + w(u, v)`，并记录前驱 `prev[v] = u`。

重复 `V` 轮（或直到剩余节点都不可达）后，所有可达节点的 `dist` 就是最短距离。边权非负保证了「先锁定即最短」：后面不可能再出现一条更短的路绕回 `u`。

## 执行过程

以经典 6 节点无向图为例（边为双向）：`A–B 7`、`A–C 9`、`A–F 14`、`B–C 10`、`B–D 15`、`C–D 11`、`C–F 2`、`D–E 6`、`E–F 9`，起点 `A`：

| 轮次 | 锁定节点 | 锁定时的 `dist` | 本轮的松弛（`dist[u] + w`） | 更新后的 `dist` |
| --- | --- | --- | --- | --- |
| 1 | `A` | 0 | `B=7`、`C=9`、`F=14` | `B=7, C=9, F=14` |
| 2 | `B` | 7 | `C=17`（不优）、`D=22` | `D=22` |
| 3 | `C` | 9 | `D=20`、`F=11` | `D=20, F=11` |
| 4 | `F` | 11 | `E=20` | `E=20` |
| 5 | `D` | 20 | `E=26`（不优） | 无 |
| 6 | `E` | 20 | `F=29`（不优） | 无 |

最终 `dist` 为 `A=0`、`B=7`、`C=9`、`D=20`、`E=20`、`F=11`。如果图中有完全不可达的节点，它永远不会被选中，`dist` 保持 `∞`。

## 代码

```js
function dijkstra(n, edges, start) {
  const adj = Array.from({ length: n }, () => [])
  for (const { from, to, w } of edges) {
    adj[from].push({ to, w })
    adj[to].push({ from, w }) // 无向图：双向加边
  }

  const dist = new Array(n).fill(Infinity)
  const done = new Array(n).fill(false)
  const prev = new Array(n).fill(-1)
  dist[start] = 0

  for (let round = 0; round < n; round++) {
    let u = -1
    for (let i = 0; i < n; i++) {
      if (!done[i] && (u === -1 || dist[i] < dist[u])) u = i
    }
    if (u === -1 || dist[u] === Infinity) break // 剩余节点都不可达
    done[u] = true

    for (const { to, w } of adj[u]) {
      const cand = dist[u] + w
      if (cand < dist[to]) {
        dist[to] = cand
        prev[to] = u
      }
    }
  }

  return { dist, prev }
}
```

## 复杂度分析

- **朴素实现**（每轮线性找最小 + 遍历出边）：`O(V²)`，适合稠密图；
- **优先队列（堆）优化**：把「找未锁定里 `dist` 最小的节点」交给最小堆，复杂度 `O((V + E) log V)`，更适合稀疏图；
- **空间**：`O(V + E)`，邻接表存图，另需 `dist / done / prev` 数组。

## 易错点

- **边权不能为负**：有负权边时「先锁定即最短」的前提失效，应改用 Bellman-Ford 或 SPFA。
- 每轮必须跳过已锁定的节点，并且选的是未锁定节点里 `dist` 最小的那个。
- 不可达节点的 `dist` 保持 `∞`，不要拿 `∞` 去做加法或参与候选值比较。
- 无向图要双向建边（`u → v` 和 `v → u` 都加）；只加一边会变成有向图，结果完全不对。
- 松弛时用严格小于 `cand < dist[to]` 才更新；如果还要求输出路径，需要同步维护 `prev` 数组。