---
title: "Two-Way 字符串匹配"
slug: "two-way"
date: 2026-09-11
updated: 2026-12-21
category: "数据结构与算法"
section: "字符串算法"
source: "https://zcnbjk09hu9v.feishu.cn/wiki/OtOcwng66iQIV0kCYKKcqRX4noc"
source_token: "SEC9d0iqwo0gk3xFqPOczqY1nDd"
order: 0
description: "Two-Way 算法先用 maxSuffixLess 和 maxSuffixGreater 分别求出 <= 与 >= 意义下最大后缀的起点，取更靠右者为切点 cutPos，把模式串切成左串 x[0..cutPos] 和右"
---
> 算法可视化：[Two-Way 字符串匹配可视化](/lab/two-way/) —— 预处理切点、周期与真 / 假分支，以及右扫 / 左扫与窗口跳跃都能一步一步看。

Two-Way 算法先用 `maxSuffixLess` 和 `maxSuffixGreater` 分别求出 `<=` 与 `>=` 意义下最大后缀的起点，取更靠右者为切点 `cutPos`，把模式串切成左串 `x[0..cutPos]` 和右串 `x[cutPos+1..m-1]`；再用 `memcmp(x, x+period, cutPos+1)` 判断模式串是否以 `period` 为周期重复，据此分成真分支（有周期，带 memory 记忆优化）和假分支（无周期，重算安全大步长）两条搜索路径。搜索时总是先从切点右侧向右扫右串，右串失配小步跳 `scanPos - cutPos`；右串全对后再从切点向左扫左串，左扫结束后（无论命中与否）跳一个 `period`（真分支还更新 `memory`），从而保证不漏匹配且整体线性。

---

## 1. 核心思想

- 预处理阶段把模式串切成左串 `x[0..cutPos]` 和右串 `x[cutPos+1..m-1]`。
- 搜索时：

  1. 先从切点右侧从左到右比对右串；
  2. 右串全部匹配后，才从切点从右到左比对左串。
- 右串失配：小步跳 `scanPos - cutPos`（已尝试的右串长度）。
- 左扫结束（失配或成功）：跳 `period`（大步）。
- 关键分支：是否 `memcmp(x, x+period, cutPos+1) == 0` 决定走真分支还是假分支，两者搜索细节不同。

---

## 2. 预处理：切分与周期

### 2.1 找两个候选切点

对模式串 `x`，长度 `m`：

1. `<=` 意义下最大后缀：`(posLess, periodLess) = maxSuffixLess(x)`
2. `>=` 意义下最大后缀（等价于正常字典序下最小后缀）：`(posGreater, periodGreater) = maxSuffixGreater(x)`

取更靠右者为切点，并带上其对应周期：

```
若 posLess > posGreater：
    cutPos = posLess
    period = periodLess
否则：
    cutPos = posGreater
    period = periodGreater
```

### 2.2 切分规则

- 左串：`x[0 .. cutPos]`（长度 `cutPos+1`，包含切点字符）
- 右串：`x[cutPos+1 .. m-1]`（长度 `m-cutPos-1`）

注意：后缀的首字符归入左串。

---

## 3. 全局周期 `period` 与分支判断

`period` 是预处理得到的模式串周期。但搜索前必须用以下判据决定走哪条分支：

```
若 x[0..cutPos] == x[period..period+cutPos]：   // 即 memcmp(x, x+period, cutPos+1)==0
    → 真分支（有周期）
否则：
    → 假分支（无周期），并重算 period：
      period = max(cutPos + 1, m - cutPos - 1) + 1
```

> ⚠️ 注意：假分支的 `period` 不是 `m`，而是 `max(cutPos+1, m-cutPos-1)+1` 这个保证不漏匹配的安全大步长。

---

## 4. 搜索阶段

设当前窗口起点为 `window`，文本为 `y`，长度 `n`。

### 4.1 真分支（有周期，带 memory）

```sql
memory = -1
当 window <= n - m:
    右扫 scanPos = max(cutPos, memory) + 1 → m-1：
        若右串在 scanPos 处失配：
            window += scanPos - cutPos
            memory = -1
        若右串全对：
            左扫 scanPos = cutPos → memory（从右到左）：
                若左串全对（scanPos <= memory）：输出 window
                无论对错：
                    window += period
                    memory = m - period - 1
```

要点：

- 右扫起点受 `memory` 影响，已确认匹配的部分不重扫。
- 右失配跳 `scanPos - cutPos`（已尝试的右串长度），并清空 `memory`。
- 左扫只扫到 `memory` 为止（`memory` 左侧之前已确认匹配）。
- 左扫结束后（无论命中与否）都 `window += period`，并设 `memory = m - period - 1`。

### 4.2 假分支（无周期）

```sql
period = max(cutPos + 1, m - cutPos - 1) + 1
当 window <= n - m:
    右扫 scanPos = cutPos + 1 → m-1：
        若右串在 scanPos 处失配：
            window += scanPos - cutPos
        若右串全对：
            左扫 scanPos = cutPos → 0（从右到左）：
                若左串全对（scanPos < 0）：输出 window
                无论对错：
                    window += period
```

要点：

- 没有 `memory`，右扫每次固定从 `cutPos+1` 开始。
- 右失配跳 `scanPos - cutPos`。
- 左扫必须扫到 `-1`（无记忆可提前停）。
- 左扫结束后跳重算的 `period`。

## 5. 完整流程总结

```
预处理：
  1. (posLess, periodLess) = maxSuffixLess(x)
     // <= 意义下最大后缀起点 posLess 及周期 periodLess

  2. (posGreater, periodGreater) = maxSuffixGreater(x)
     // >= 意义下最大后缀起点 posGreater 及周期 periodGreater

  3. 若 posLess > posGreater：
         cutPos = posLess
         period = periodLess
     否则：
         cutPos = posGreater
         period = periodGreater

  4. 左串 = x[0..cutPos]，右串 = x[cutPos+1..m-1]

  5. 若 x[0..cutPos] == x[period..period+cutPos]：
         // 判据：memcmp(x, x+period, cutPos+1) == 0

         —— 真分支（有周期）——
         搜索：
           当 window <= n - m:
               右扫 scanPos = max(cutPos, memory) + 1 → m-1：
                   若右串在 scanPos 处出错：
                       window += scanPos - cutPos
                       memory = -1
                   若右串全对：
                       左扫 scanPos = cutPos → memory（从右到左）：
                           若左串全对（scanPos <= memory）：输出 window
                           无论对错：
                               window += period
                               memory = m - period - 1
     否则：
         —— 假分支（无周期）——
         period = max(cutPos + 1, m - cutPos - 1) + 1    // 重算！

         搜索：
           当 window <= n - m:
               右扫 scanPos = cutPos + 1 → m-1：
                   若右串在 scanPos 处出错：
                       window += scanPos - cutPos
                   若右串全对：
                       左扫 scanPos = cutPos → 0（从右到左）：
                           若左串全对（scanPos < 0）：输出 window
                           无论对错：
                               window += period

变量语义对照：
  posLess        —— <= 意义下最大后缀起点
  periodLess     —— posLess 对应的周期
  posGreater     —— >= 意义下最大后缀起点
  periodGreater  —— posGreater 对应的周期
  cutPos         —— 切点：左串终点、右串起点前一位
  period         —— 周期（假分支会重算）
  window         —— 窗口在文本中的起点
  scanPos        —— 当前扫描位置
  memory         —— 左串已确认匹配到的最右下标（仅真分支）
```

---

**源码**

```go
// ============================================================
// maxSuffixLess：在 "字典序 <= 意义" 下找模式串的最大后缀
// 返回该后缀的起始下标，并通过 outPeriod 输出对应周期
// ============================================================
func maxSuffixLess(pattern string, m int, outPeriod *int) int {
        bestSuffixStart := -1 // 当前已知最大后缀的起始下标；-1 代表空后缀（基准）
        candSuffixStart := 0  // 当前候选后缀的起始下标
        compareOffset := 1    // 候选 vs 最大后缀：已确认相等的偏移 + 1
        *outPeriod = 1        // 推导出的周期，初值 1

        // 候选后缀 + 偏移仍在串内才继续
        for candSuffixStart+compareOffset < m {
                candChar := pattern[candSuffixStart+compareOffset] // 候选后缀在偏移处的字符
                bestChar := pattern[bestSuffixStart+compareOffset] // 最大后缀在偏移处的字符

                if candChar < bestChar {
                        // 候选后缀在偏移处更小 → 不可能是最大后缀
                        // 但 candSuffixStart..candSuffixStart+compareOffset-1 是周期重复，整段跳过
                        candSuffixStart += compareOffset
                        compareOffset = 1
                        *outPeriod = candSuffixStart - bestSuffixStart
                } else if candChar == bestChar {
                        // 偏移处字符相等，继续往后比
                        if compareOffset != *outPeriod {
                                compareOffset++ // 还没凑满一个完整周期
                        } else {
                                // 已比满一个完整周期仍相等 → 候选起点可前进一个周期
                                candSuffixStart += *outPeriod
                                compareOffset = 1
                        }
                } else {
                        // candChar > bestChar：候选后缀更大 → 成为新的最大后缀
                        bestSuffixStart = candSuffixStart
                        candSuffixStart = bestSuffixStart + 1
                        compareOffset = 1
                        *outPeriod = 1
                }
        }
        return bestSuffixStart
}

// ============================================================
// maxSuffixGreater：在 "字典序 >= 意义" 下找模式串的最大后缀
// 与 maxSuffixLess 完全对称，只把比较方向反过来
// ============================================================
func maxSuffixGreater(pattern string, m int, outPeriod *int) int {
        bestSuffixStart := -1
        candSuffixStart := 0
        compareOffset := 1
        *outPeriod = 1

        for candSuffixStart+compareOffset < m {
                candChar := pattern[candSuffixStart+compareOffset]
                bestChar := pattern[bestSuffixStart+compareOffset]

                if candChar > bestChar {
                        candSuffixStart += compareOffset
                        compareOffset = 1
                        *outPeriod = candSuffixStart - bestSuffixStart
                } else if candChar == bestChar {
                        if compareOffset != *outPeriod {
                                compareOffset++
                        } else {
                                candSuffixStart += *outPeriod
                                compareOffset = 1
                        }
                } else {
                        bestSuffixStart = candSuffixStart
                        candSuffixStart = bestSuffixStart + 1
                        compareOffset = 1
                        *outPeriod = 1
                }
        }
        return bestSuffixStart
}

// ============================================================
// strStr：Two-Way 字符串匹配
// 返回 needle 在 haystack 中首次出现的下标，不存在返回 -1
// ============================================================
func strStr(haystack string, needle string) int {
        pattern := needle
        text := haystack
        m := len(pattern)
        n := len(text)

        if m == 0 {
                return 0
        }
        if n < m {
                return -1
        }

        // ---------- 预处理 1：两个候选切点及其周期 ----------
        periodLess, periodGreater := 0, 0
        posLess := maxSuffixLess(pattern, m, &periodLess)
        posGreater := maxSuffixGreater(pattern, m, &periodGreater)

        // ---------- 预处理 2：取更靠右的切点作为切分位置 ----------
        cutPos := posLess // 切点：左串终点、右串起点前一位
        period := periodLess
        if posGreater > posLess {
                cutPos = posGreater
                period = periodGreater
        }
        // 此后：左串 = pattern[0..cutPos]，右串 = pattern[cutPos+1..m-1]

        // ---------- 预处理 3：判断模式串是否以 period 为周期重复 ----------
        // 判据：pattern[0..cutPos] 是否等于 pattern[period..period+cutPos]
        isPeriodic := true
        for checkIdx := 0; checkIdx <= cutPos; checkIdx++ {
                if pattern[checkIdx] != pattern[period+checkIdx] {
                        isPeriodic = false
                        break
                }
        }

        // ============================================================
        // 搜索阶段
        // ============================================================
        if isPeriodic {
                // ========== 真分支：有周期，可用 memory 记忆优化 ==========
                windowStart := 0 // 当前窗口在文本中的起始位置
                memory := -1     // 记忆：左串已确认匹配到的最右下标

                for windowStart <= n-m {
                        // ---------- 先扫右串（从左到右）----------
                        // 起点 = max(cutPos, memory) + 1：有记忆则从记忆右侧续扫
                        rightScanPos := cutPos
                        if memory > rightScanPos {
                                rightScanPos = memory
                        }
                        rightScanPos++

                        for rightScanPos < m &&
                                pattern[rightScanPos] == text[rightScanPos+windowStart] {
                                rightScanPos++
                        }

                        if rightScanPos >= m {
                                // ---------- 右串全对，再扫左串（从右到左）----------
                                leftScanPos := cutPos
                                // 只扫到 memory 为止：memory 左侧之前已确认匹配，无需重扫
                                for leftScanPos > memory &&
                                        pattern[leftScanPos] == text[leftScanPos+windowStart] {
                                        leftScanPos--
                                }

                                if leftScanPos <= memory {
                                        return windowStart // 左串也全对 → 命中
                                }

                                // 左串失配：有周期 period，整个模式可右移一个周期
                                windowStart += period
                                // 更新记忆：右移后左端 m-period 个字符已确认对应上
                                memory = m - period - 1
                        } else {
                                // ---------- 右串失配 ----------
                                // 已成功比较右串的 (rightScanPos - cutPos) 个字符
                                windowStart += rightScanPos - cutPos
                                memory = -1 // 窗口变了，记忆作废
                        }
                }
        } else {
                // ========== 假分支：无周期 ==========
                // 没有 memory 机制，每次左扫都要扫到 -1
                // period 重算为安全大步长：max(cutPos+1, m-cutPos-1) + 1
                safeShiftBase := cutPos + 1
                if m-cutPos-1 > safeShiftBase {
                        safeShiftBase = m - cutPos - 1
                }
                period = safeShiftBase + 1

                windowStart := 0
                for windowStart <= n-m {
                        // ---------- 先扫右串（从左到右）----------
                        rightScanPos := cutPos + 1
                        for rightScanPos < m &&
                                pattern[rightScanPos] == text[rightScanPos+windowStart] {
                                rightScanPos++
                        }

                        if rightScanPos >= m {
                                // ---------- 右串全对，再扫左串（从右到左）----------
                                leftScanPos := cutPos
                                for leftScanPos >= 0 &&
                                        pattern[leftScanPos] == text[leftScanPos+windowStart] {
                                        leftScanPos--
                                }

                                if leftScanPos < 0 {
                                        return windowStart // 左串也全对 → 命中
                                }
                                // 左串失配：跳 period（保守大步长，保证不漏）
                                windowStart += period
                        } else {
                                // ---------- 右串失配 ----------
                                windowStart += rightScanPos - cutPos
                        }
                }
        }
        return -1
}
```
