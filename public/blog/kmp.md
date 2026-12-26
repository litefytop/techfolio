---
title: "KMP 字符串匹配"
slug: "kmp"
date: 2026-12-21
updated: 2026-12-21
category: "数据结构与算法"
section: "字符串算法"
order: 0
description: "KMP 用 next（pi）数组记录模式串每个前缀的最长相等前后缀长度：失配时模式串按 pi 回退，主串指针只前进不回退，整体线性时间 O(n + m)。"
---
KMP（Knuth–Morris–Pratt）解决的是子串查找：在长度 `n` 的主串 `text` 里找长度 `m` 的模式串 `pattern` 第一次出现的位置。朴素匹配在失配时把主串指针回退到本轮起点的下一位，最坏 `O(n·m)`；KMP 用一张 `next`（也叫 `pi`、前缀函数）数组记住模式串自身的前后缀信息，失配时只退模式串、不退主串，做到 `O(n + m)`。

> 算法可视化：[KMP 字符串匹配可视化](/lab/kmp/) —— 构建 `next` 数组与匹配过程可以分步看、自动播放、换任意输入。

## 核心概念：最长相等前后缀

对模式串 `pattern[0..i]`，它的「相等前后缀」是指既是前缀又是后缀、且长度小于整段的子串。`pi[i]` 就是它最长的那个相等前后缀的长度。

例如 `pattern = "ABABC"`：

| i | 前缀 `pattern[0..i]` | 最长相等前后缀 | `pi[i]` |
| --- | --- | --- | --- |
| 0 | `A` | 无 | 0 |
| 1 | `AB` | 无 | 0 |
| 2 | `ABA` | `A` | 1 |
| 3 | `ABAB` | `AB` | 2 |
| 4 | `ABABC` | 无 | 0 |

`pi` 的含义：`pattern[0..i]` 的前 `pi[i]` 个字符，和它的后 `pi[i]` 个字符完全相同。失配时，我们已经知道主串里刚读过的 `pi[i-1]` 个字符正好等于模式串的前缀，所以可以直接把模式串右移到前缀的位置继续比，而不必重读主串。

## 构建 next（pi）数组

递推计算：已知 `pi[0..i-1]`，求 `pi[i]` 时，先令 `j = pi[i-1]`（当前最长相等前后缀长度），比较 `pattern[i]` 与 `pattern[j]`：

1. 相等：`pi[i] = j + 1`，前后缀同时延长一位。
2. 不相等：令 `j = pi[j-1]`，把候选前后缀退到次长，继续比较；直到 `j == 0` 仍不相等时 `pi[i] = 0`。

```js
function buildPi(pattern) {
  const m = pattern.length
  const pi = new Array(m).fill(0)
  for (let i = 1; i < m; i++) {
    let j = pi[i - 1]
    while (j > 0 && pattern[i] !== pattern[j]) {
      j = pi[j - 1] // 沿着前缀函数退回次长候选
    }
    if (pattern[i] === pattern[j]) j++
    pi[i] = j
  }
  return pi
}
```

整个循环里 `i` 只增不减，`j` 每次回退都在把之前攒下的长度还回去，所以构建 `pi` 的总比较次数是 `O(m)`。

## 匹配过程

主串指针 `i` 从 `0` 走到 `n-1`，模式串指针 `j` 表示当前已匹配的模式串前缀长度，初始 `j = 0`：

1. `text[i] === pattern[j]`：`i` 和 `j` 同时前进一位；若 `j === m` 说明找到了一次完整匹配（起点 `i - m + 1`）。要找下一次，可令 `j = pi[m - 1]` 继续。
2. 不相等且 `j > 0`：模式串右滑 `j - pi[j - 1]` 位，即 `j = pi[j - 1]`，主串指针 `i` 不动，拿新的 `pattern[j]` 和同一个 `text[i]` 再比。
3. 不相等且 `j === 0`：第一个字符都对不上，`i` 前进一位。

```js
function kmpSearch(text, pattern) {
  if (pattern.length === 0) return 0
  const pi = buildPi(pattern)
  let j = 0
  for (let i = 0; i < text.length; i++) {
    while (j > 0 && text[i] !== pattern[j]) {
      j = pi[j - 1] // 只退模式串，不退主串
    }
    if (text[i] === pattern[j]) j++
    if (j === pattern.length) return i - pattern.length + 1
  }
  return -1
}
```

### 为什么主串指针不回退

失配发生在 `text[i]` 与 `pattern[j]` 时，说明 `text[i-j..i-1] === pattern[0..j-1]`。设 `k = pi[j-1]`，则 `pattern[0..k-1] === pattern[j-k..j-1]`。把模式串右移 `j-k` 位后，`pattern[0..k-1]` 正对着主串刚读过的 `text[i-k..i-1]`，这一段已经确认匹配，下一次比较直接从 `text[i]` 继续即可。中间那段偏移量小于 `j-k` 的对齐方式不可能匹配，因为否则 `pi[j-1]` 就能取到更大的值；这正是 `pi` 是「最长」相等前后缀的作用。

## 复杂度分析

- 构建 `next` 数组：`i` 单调递增，`while` 中 `j` 的下降总量不超过它上升的总量，均摊 `O(m)`。
- 匹配过程：`i` 一共前进 `n` 次，`j` 每次回退都对应之前的一次前进，总比较次数 `O(n)`。
- 空间：`pi` 数组 `O(m)`；总时间 `O(n + m)`。

## 与 Two-Way 的关系

KMP 从模式串的**前缀函数**出发做回退；[Two-Way 字符串匹配](/notes/two-way/) 走的是另一条路：把模式串切成左右两段，先向右扫右串、再从右向左扫左串，靠「最大后缀 + 周期」决定每次窗口右移多少，同样保证线性时间，且常数更小。两者都可以在 [算法可视化](/lab/) 里一步一步对照着看。