---
title: "9. 回文数"
slug: "9-hui-wen-shu"
date: 2026-10-16
updated: 2026-10-25
category: "数据结构与算法"
section: "简单难度"
source: "https://zcnbjk09hu9v.feishu.cn/wiki/GfspwfDm5ihTOakA49ycnNcynk1"
source_token: "EiEFdsLL1ol76AxEsPzckWXSnYd"
order: 9
description: "给你一个整数 x ，如果 x 是一个回文整数，返回 true ；"
---
给你一个整数 `x` ，如果 `x` 是一个回文整数，返回 `true` ；否则，返回 `false` 。

回文数是指正序（从左向右）和倒序（从右向左）读都是一样的整数。

**提示：**

- `-2(31) <= x <= 2(31) - 1`
- 反转整数时注意溢出。

---

**数字法**

```go
func isPalindrome(x int) bool {
    if x < 0 || (x%10 == 0 && x != 0) {
        return false
    }

    rev := 0
    for x > rev {
        rev = rev*10 + x%10
        x /= 10
    }

    return x == rev || x == rev/10
}

```

所有对称性判断都可以用"反一半再比"的思路，避免溢出。

### 为什么循环条件是 `x > rev`？

- `x` 在不断变小（每次除以 10）。
- `rev` 在不断变大（每次乘 10）。
- 当 `rev` 追上或超过 `x` 时，说明后半部分已经反完，再反就重复了 → 停。
- 写成 `for x > rev`（Go 的 for 是"满足则继续"），等价于"当 `x <= rev` 时停"。
