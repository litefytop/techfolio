---
title: "BFS 广度优先搜索 · 网格最短路"
slug: "bfs"
date: 2026-12-24
updated: 2026-12-24
category: "数据结构与算法"
section: "数据结构与算法"
order: 0
description: "BFS 用队列按层扩散：起点入队，每次弹出队头并把未访问邻居入队。无权网格里节点按距离从小到大出队，终点第一次被访问时的步数就是最短路径，时间 O(V + E)。"
---
广度优先搜索（Breadth-First Search，BFS）从起点出发，按「离起点的层数」一圈一圈向外扩散。只要图中每条边的代价相同（无权图，或网格里每走一步代价都是 1），第一次到达某个节点时走过的步数就是最短距离，这是 BFS 求解无权最短路的核心依据。

> 算法可视化：[BFS 广度优先搜索 · 网格最短路](/lab/bfs/) —— 队列的入队 / 出队、逐层扩散、`dist` 更新与路径回溯都能一步一步看。

## 问题描述

给定一个网格迷宫：`S` 是起点、`E` 是终点、`.` 是空地、`#` 是墙，每次只能向上、下、左、右四个方向走一格，不能穿墙、不能越界。求从 `S` 到 `E` 的最少步数，并给出其中一条最短路径；如果不可达则报告无解。

## 核心思想

用队列（先进先出）维护「待扩展的节点」：

1. 起点入队，记 `dist[S] = 0`；
2. 每次从队头取出一个节点 `u`，遍历它四个方向的邻居 `v`；
3. 如果 `v` 在网格内、不是墙、并且还没被访问过，就令 `dist[v] = dist[u] + 1`、记录前驱 `parent[v] = u`，然后把 `v` 入队；
4. 重复到队列为空，或终点第一次被取出 / 被发现。

因为队列保证先出队的节点距离不大于后出队的节点，所以每个节点第一次被访问时拿到的就是最短距离。记录 `parent` 后，从终点沿着前驱一路倒推回起点，就得到一条最短路径。

## 执行过程

以下面的 4×4 网格为例（`S` 在左上角，`E` 在右下角）：

```
S . . #
. # . #
. . . .
# # . E
```

从 `S` 出发逐层扩散，各格子的最短步数 `dist` 为：

```
0 1 2 #
1 # 3 #
2 3 4 5
# # 5 6
```

- 第 1 层（距离 1）：`(0,1)`、`(1,0)`；
- 第 2 层：`(0,2)`、`(2,0)`；
- 第 3 层：`(1,2)`、`(2,1)`；
- 第 4 层：`(2,2)`；
- 第 5 层：`(2,3)`、`(3,2)`；
- 第 6 层：终点 `(3,3)`，距离 6。

沿 `parent` 倒推得到一条最短路径：`(0,0) → (0,1) → (0,2) → (1,2) → (2,2) → (3,2) → (3,3)`，共 6 步。

## 代码

```js
function bfsShortestPath(grid, start, end) {
  const R = grid.length
  const C = grid[0].length
  const dist = Array.from({ length: R }, () => new Array(C).fill(-1))
  const parent = Array.from({ length: R }, () => new Array(C).fill(null))
  const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]]
  const queue = [start]
  dist[start[0]][start[1]] = 0

  for (let head = 0; head < queue.length; head++) {
    const [r, c] = queue[head]
    if (r === end[0] && c === end[1]) break
    for (const [dr, dc] of dirs) {
      const nr = r + dr
      const nc = c + dc
      if (nr < 0 || nr >= R || nc < 0 || nc >= C) continue // 越界
      if (grid[nr][nc] === '#') continue                     // 墙
      if (dist[nr][nc] !== -1) continue                      // 已访问
      dist[nr][nc] = dist[r][c] + 1
      parent[nr][nc] = [r, c]
      queue.push([nr, nc])
    }
  }

  if (dist[end[0]][end[1]] === -1) return { distance: -1, path: [] }
  const path = []
  let cur = end
  while (cur) {
    path.push(cur)
    cur = parent[cur[0]][cur[1]]
  }
  return { distance: dist[end[0]][end[1]], path: path.reverse() }
}
```

## 复杂度分析

设网格大小为 `R × C`，节点数 `V = R × C`，每个格子最多 4 条边、`E = O(V)`：

- **时间**：`O(R × C)`，每个格子最多入队、出队一次；
- **空间**：`O(R × C)`，`dist / parent` 数组与队列都需要与格子数同阶的空间。

## 易错点

- **入队时就标记已访问**，而不是出队时才标记；否则同一个格子可能被多个邻居重复入队，复杂度和结果都会乱。
- 终点可能被墙完全围住不可达，要正确输出无解（`dist[E] = -1`），不能假定一定有路。
- 网格只能上下左右四个方向；如果题目允许斜着走（8 方向），最短路的含义就不一样了。
- 注意越界判断和墙壁判断的顺序，先判越界再访问 `grid[nr][nc]`。
- BFS 只适合「每步代价相同」的图；边权不同时要用 Dijkstra（见 [Dijkstra 最短路径](/notes/dijkstra/)）。