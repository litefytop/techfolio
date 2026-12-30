---
title: "反转链表"
slug: "reverse-linked-list"
date: 2026-12-24
updated: 2026-12-24
category: "数据结构与算法"
section: "数据结构与算法"
order: 0
description: "反转链表用 prev / curr / next 三个指针遍历一遍：先保存下一个节点，再把 curr.next 掉头指向 prev；时间 O(n)、空间 O(1)，不新建节点。"
---
反转链表（LeetCode 206）是链表操作的基本功：给定单链表头节点，把整条链表原地反转，原来的尾节点变成新的头节点，每个节点的 `next` 指向它在原链表里的前驱。

> 算法可视化：[反转链表可视化](/lab/reverse-linked-list/) —— `prev / curr / next` 三指针的移动与箭头掉头都能一步一步看。

## 核心思想

遍历链表时维护三个指针：

- `prev`：已经反转好的那部分链表的头节点，初始为 `null`；
- `curr`：当前正在处理的节点，初始为原链表头 `head`；
- `next`：暂存 `curr.next`，防止改指针后找不到后面的链表。

每一轮做四件事：

1. 先保存后继：`next = curr.next`；
2. 掉头：`curr.next = prev`；
3. `prev` 前移到 `curr`；
4. `curr` 前移到 `next`。

当 `curr` 变成 `null` 时遍历结束，此时的 `prev` 就是反转后的新头节点。

## 执行过程

以链表 `1 → 2 → 3 → 4 → 5` 为例：

| 步骤 | `prev` | `curr` | `next`（先保存） | 掉头后 |
| --- | --- | --- | --- | --- |
| 初始 | `null` | `1` | `2` | — |
| 1 | `null` | `1` | `2` | `1 → null` |
| 2 | `1` | `2` | `3` | `2 → 1` |
| 3 | `2` | `3` | `4` | `3 → 2 → 1` |
| 4 | `3` | `4` | `5` | `4 → 3 → 2 → 1` |
| 5 | `4` | `5` | `null` | `5 → 4 → 3 → 2 → 1` |
| 结束 | `5` | `null` | — | 新头节点为 `5` |

## 代码

```js
function reverseList(head) {
  let prev = null
  let curr = head
  while (curr) {
    const next = curr.next // 1. 先记住后面
    curr.next = prev       // 2. 当前节点掉头
    prev = curr            // 3. prev 前移
    curr = next            // 4. curr 前移
  }
  return prev
}
```

## 复杂度分析

- **时间**：`O(n)`，每个节点恰好处理一次；
- **空间**：`O(1)`，迭代写法只用了 `prev / curr / next` 三个指针，没有新建节点。

（递归写法代码更短，但递归栈需要 `O(n)` 额外空间，超长链表还可能栈溢出。）

## 易错点

- 掉头之前一定要先保存 `curr.next`，否则后面的链表就断了，找不回来。
- 循环结束时 `curr` 是 `null`，新的头节点是 `prev`，不要返回 `curr` 或原 `head`。
- 空链表 `head = null` 时循环不执行，直接返回 `null`，写法天然兼容。
- 这是原地反转，不要新建节点复制值，否则白花 `O(n)` 空间。
- 链表如果意外成环，遍历不会结束，需要先确认输入是合法单链表。