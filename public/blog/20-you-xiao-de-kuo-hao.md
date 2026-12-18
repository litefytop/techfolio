---
title: "20. 有效的括号"
slug: "20-you-xiao-de-kuo-hao"
date: 2026-10-17
updated: 2026-10-25
category: "数据结构与算法"
section: "简单难度"
source: "https://zcnbjk09hu9v.feishu.cn/wiki/Wgu5wZkJQitr7bkXmFKcoR5rnII"
source_token: "Is6QdFHoaoYta7x3cftcFeTZnMe"
order: 20
description: "给定一个只包括 '('，')'，'{'，'}'，'['，']' 的字符串 s ，判断字符串是否有效。"
---
给定一个只包括 `'('`，`')'`，`'{'`，`'}'`，`'['`，`']'` 的字符串 `s` ，判断字符串是否有效。

有效字符串需满足：

1. 左括号必须用相同类型的右括号闭合。
2. 左括号必须以正确的顺序闭合。
3. 每个右括号都有一个对应的相同类型的左括号。

**提示：**

- `1 <= s.length <= 10(4)`
- `s` 仅由括号 `'()[]{}'` 组成

---

**静态数组索引**

```go
var pairs = [128]byte{')': '(', ']': '[', '}': '{'}

func isValid(s string) bool {
    stack := make([]byte, 0, len(s))
    for i := 0; i < len(s); i++ {
        c := s[i]
        if open := pairs[c]; open != 0 { 
            if len(stack) == 0 || stack[len(stack)-1] != open {
                return false
            }
            stack = stack[:len(stack)-1]
        } else {
            stack = append(stack, c)
        }
    }
    return len(stack) == 0
}
```

**条件分支**

```go
func isValid(s string) bool {
        stack := make([]byte, 0, len(s))
        for i := 0; i < len(s); i++ {
                c := s[i]
                switch c {
                case '(', '[', '{':
                        stack = append(stack, c)
                case ')', ']', '}':
                        if len(stack) == 0 {
                                return false
                        }
                        top := stack[len(stack)-1]
                        if (c == ')' && top != '(') ||
                                (c == ']' && top != '[') ||
                                (c == '}' && top != '{') {
                                return false
                        }
                        stack = stack[:len(stack)-1]
                }
        }
        return len(stack) == 0
}
```

**三种映射方式对比**

| 方案 | 时间 | 空间 | 评价 |
|-|-|-|-|
| `switch` | 2\~3 次比较 + 分支 | **0 字节** | 最省内存，3 种括号够用 |
| `[128]byte` 数组 | 1 次 L1 load + 1 次比较 | 编译期初始化，**零堆分配** | 表驱动，可扩展，实测与 switch 持平 |
| `map[byte]byte` | 哈希计算 + 桶定位，可能 cache miss | **≥200B + 堆分配** | 能用直接寻址就不用哈希，key 不可索引时才用 |

> 数组大小需按字符集确定：若字符集扩展，须按 ASCII 码范围增大数组，否则下标越界 panic。

ASCII 表
