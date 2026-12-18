---
title: "26. 删除有序数组中的重复项"
slug: "26-shan-chu-you-xu-shu-zu-zhong-de-chong-fu-xiang"
date: 2026-10-25
updated: 2026-10-25
category: "数据结构与算法"
section: "简单难度"
source: "https://zcnbjk09hu9v.feishu.cn/wiki/NBWVwEDCKinLnOktci8c97e4nMh"
source_token: "WFWgdgNQDohhLNxBB2fc6bkinDf"
order: 26
description: "给你一个 非严格递增排列 的数组 nums ，请你 原地 删除重复出现的元素，使每个元素 只出现一次 ，返回删除后数组的新长度。"
---
给你一个 **非严格递增排列** 的数组 `nums` ，请你[ **原地**](http://baike.baidu.com/item/%E5%8E%9F%E5%9C%B0%E7%AE%97%E6%B3%95) 删除重复出现的元素，使每个元素 **只出现一次** ，返回删除后数组的新长度。元素的 **相对顺序** 应该保持 **一致** 。然后返回 `nums` 中唯一元素的个数。

考虑 `nums` 的唯一元素的数量为 `k`。去重后，返回唯一元素的数量 `k`。

`nums` 的前 `k` 个元素应包含 **排序后** 的唯一数字。下标 `k - 1` 之后的剩余元素可以忽略。

**判题标准:**

系统会用下面的代码来测试你的题解:

```java
int[] nums = [...]; // 输入数组
int[] expectedNums = [...]; // 长度正确的期望答案

int k = removeDuplicates(nums); // 调用

assert k == expectedNums.length;
for (int i = 0; i < k; i++) {
    assert nums[i] == expectedNums[i];
}
```

如果所有断言都通过，那么您的题解将被 **通过**。

**提示：**

- `1 <= nums.length <= 3 * 10(4)`
- `-100 <= nums[i] <= 100`
- `nums` 已按 **非递减** 顺序排列。

---

**双指针**

```go
func removeDuplicates(nums []int) int {
    cur:=0
    for i:=1;i<len(nums);i++{
        if nums[i]>nums[cur]{
            cur++
            nums[cur]=nums[i]
        }
    }
    return cur+1
}
```
