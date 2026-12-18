---
title: "14. 最长公共前缀"
slug: "14-zui-zhang-gong-gong-qian-zhui"
date: 2026-10-17
updated: 2026-10-25
category: "数据结构与算法"
section: "简单难度"
source: "https://zcnbjk09hu9v.feishu.cn/wiki/O6pkw4LxAilr4pksJ72cHlNTnvf"
source_token: "IIp8diKKEoTKAzxLrZPcKgX9nDv"
order: 14
description: "编写一个函数来查找字符串数组中的最长公共前缀。"
---
编写一个函数来查找字符串数组中的最长公共前缀。

如果不存在公共前缀，返回空字符串 `""`。

**提示：**

- `1 <= strs.length <= 200`
- `0 <= strs[i].length <= 200`
- `strs[i]` 如果非空，则仅由小写英文字母组成

---

**纵向扫描**

```go
func longestCommonPrefix(strs []string) string {
        for i := 0; i < len(strs[0]); i++ {
                for j := 1; j < len(strs); j++ {
                        if i >= len(strs[j]) || strs[j][i] != strs[0][i] {
                                return strs[0][:i]
                        }
                }
        }
        return strs[0]
}
```

**四种解法对比**

| 解法 | 时间 | 空间 | 评价 |
|-|-|-|-|
| **纵向扫描** | **O(S)** | O(1) | 最优，遇错即返回，理论下界 |
| 水平扫描（两两取前缀） | O(S) | O(m) | 常数更大，每轮要生成新串 |
| 排序后比首尾 | O(n·m·log n) | O(1) | 思路巧但**多一个 log n**，且原地改入参 |
| 二分长度 | O(n·m·log m) | O(1) | 多一个 log m，无优势 |
