---
title: "27. 移除元素"
slug: "27-yi-chu-yuan-su"
date: 2026-10-25
updated: 2026-10-25
category: "数据结构与算法"
section: "简单难度"
source: "https://zcnbjk09hu9v.feishu.cn/wiki/JE3pwo23viQeYgkBJZmc87m2nbh"
source_token: "KZFgdVzn9oRtDvx5DmbcNK15nxg"
order: 27
description: "给你一个数组 nums 和一个值 val，你需要 原地 移除所有数值等于 val 的元素。"
---
给你一个数组 `nums` 和一个值 `val`，你需要 [**原地**](https://baike.baidu.com/item/%E5%8E%9F%E5%9C%B0%E7%AE%97%E6%B3%95) 移除所有数值等于 `val` 的元素。元素的顺序可能发生改变。然后返回 `nums` 中与 `val` 不同的元素的数量。

假设 `nums` 中不等于 `val` 的元素数量为 `k`，要通过此题，您需要执行以下操作：

- 更改 `nums` 数组，使 `nums` 的前 `k` 个元素包含不等于 `val` 的元素。`nums` 的其余元素和 `nums` 的大小并不重要。
- 返回 `k`。

**用户评测：**

评测机将使用以下代码测试您的解决方案：

```java
int[] nums = [...]; // 输入数组
int val = ...; // 要移除的值
int[] expectedNums = [...]; // 长度正确的预期答案。
                            // 它以不等于 val 的值排序。

int k = removeElement(nums, val); // 调用你的实现

assert k == expectedNums.length;
sort(nums, 0, k); // 排序 nums 的前 k 个元素
for (int i = 0; i < k; i++) {
    assert nums[i] == expectedNums[i];
}
```

如果所有的断言都通过，你的解决方案将会 **通过**。

**提示：**

- `0 <= nums.length <= 100`
- `0 <= nums[i] <= 50`
- `0 <= val <= 100`

---

**双指针**

```go
func removeElement(nums []int, val int) int {
    i, l := 0, len(nums)
    for i < l {
        if nums[i] == val {
            nums[i] = nums[l-1]
            l--
        } else {
            i++
        }
    }
    return i
}
```
