---
title: "1. 两数之和"
slug: "1-liang-shu-zhi-he"
date: 2026-10-16
updated: 2026-10-25
category: "数据结构与算法"
section: "简单难度"
source: "https://zcnbjk09hu9v.feishu.cn/wiki/Q6KuwgIGJidb9ak1K7LcZKbtn6c"
source_token: "SOZrdqJvgoQgbtxLRLXcjrMRnPb"
order: 1
description: "给定一个整数数组 nums 和一个整数目标值 target，请你在该数组中找出 和为目标值 target  的那 两个 整数，并返回它们的数组下标。"
---
给定一个整数数组 `nums` 和一个整数目标值 `target`，请你在该数组中找出 **和为目标值** *`target`*  的那 **两个** 整数，并返回它们的数组下标。

你可以假设每种输入只会对应一个答案，并且你不能使用两次相同的元素。

你可以按任意顺序返回答案。

**提示：**

- `2 <= nums.length <= 10(4)`
- `-10(9) <= nums[i] <= 10(9)`
- `-10(9) <= target <= 10(9)`
- **只会存在一个有效答案**

---

#### 哈希表

```go
func twoSum(nums []int, target int) []int {
    m := make(map[int]int, len(nums))
    for i, v := range nums {
        if _, ok := m[target-v]; ok {
            return []int{i, m[target-v]}
        }
        m[v] = i
    }
    return nil
}

```

如果固定其中一个数 `x`，我们需要遍历整个数组来寻找另一个数 `y`，使得 `y = value - x`（其中 `value` 为输入参数）。已知key值使用哈希表是最优解。
