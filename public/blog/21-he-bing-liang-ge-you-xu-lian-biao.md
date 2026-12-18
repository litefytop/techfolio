---
title: "21. 合并两个有序链表"
slug: "21-he-bing-liang-ge-you-xu-lian-biao"
date: 2026-10-17
updated: 2026-10-25
category: "数据结构与算法"
section: "简单难度"
source: "https://zcnbjk09hu9v.feishu.cn/wiki/KbaCwNk96ifwRHkGLiNcLwnxntf"
source_token: "GQFdd97wVoRNJoxFAJGc1AOYnFe"
order: 21
description: "将两个升序链表合并为一个新的 升序 链表并返回。"
---
将两个升序链表合并为一个新的 **升序** 链表并返回。新链表是通过拼接给定的两个链表的所有节点组成的。 

**提示：**

- 两个链表的节点数目范围是 `[0, 50]`
- `-100 <= Node.val <= 100`
- `l1` 和 `l2` 均按 **非递减顺序** 排列

---

**递归法**

```go
func mergeTwoLists(list1 *ListNode, list2 *ListNode) *ListNode {
    if list1 == nil {
        return list2
    }
    if list2 == nil {
        return list1
    }

    if list1.Val <= list2.Val {
        list1.Next = mergeTwoLists(list1.Next, list2)
        return list1
    }
    list2.Next = mergeTwoLists(list1, list2.Next)
    return list2
}
```

**迭代法**

```go
func mergeTwoLists(list1, list2 *ListNode) *ListNode {
    dummy := &ListNode{}   
    cur := dummy
    for list1 != nil && list2 != nil {
        if list1.Val <= list2.Val {
            cur.Next = list1        
            list1 = list1.Next
        } else {
            cur.Next = list2        
            list2 = list2.Next
        }
        cur = cur.Next
    }
    if list1 != nil {
        cur.Next = list1           
    } else {
        cur.Next = list2
    }
    return dummy.Next              
}
```
