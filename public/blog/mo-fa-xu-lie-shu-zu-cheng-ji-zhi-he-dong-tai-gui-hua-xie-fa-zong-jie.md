---
title: "魔法序列数组乘积之和 —— 动态规划解法总结"
slug: "mo-fa-xu-lie-shu-zu-cheng-ji-zhi-he-dong-tai-gui-hua-xie-fa-zong-jie"
date: 2026-09-12
updated: 2026-10-05
category: "数据结构与算法"
section: "数据结构与算法"
source: "https://zcnbjk09hu9v.feishu.cn/wiki/M3KawSrpuiiyKGkTjG8ceb8Sn1c"
source_token: "Nps6ds1PnoZJXaxpm3Acqr35nJe"
order: 0
description: "给定一个整数数组 nums（长度为 n）和一个整数 m，定义一个“魔法序列”为长度为m 的下标序列 seq，满足："
---
## 1. 问题描述

给定一个整数数组 `nums`（长度为 `n`）和一个整数 `m`，定义一个“魔法序列”为长度为`m` 的下标序列 `seq`，满足：

- 下标从 `0` 到 `n-1` 中选取；
- 序列对应掩码的二进制表示中，置位为 $1$ 的个数恰好为 $k$。

求所有魔法序列的数组乘积之和。数组乘积定义为：若序列中下标 $t$ 出现了 $r_t$ 次，则乘积为 $\prod \text{nums}[t]^{r_t}$。

## 2. 核心公式

对于一组固定的取数方案（即每个下标 $t$ 取 $r_t$ 次，$\sum r_t = m$），这些数可以产生的不同排列数为：

$$\frac{m!}{\prod_{t=0}^{n-1} r_t!}$$

每一种排列的数组乘积都是相同的，等于 $\prod nums[t]^{r_t}$。因此该取数方案对总和的贡献为：

$$\frac{m!}{\prod r_t!} \times \prod nums[t]^{r_t} = m! \times \prod_{t} \frac{nums[t]^{r_t}}{r_t!}$$

于是，我们只需要计算所有取数方案（满足最终掩码二进制置位个数为 $k$）的

$$\prod_{t} \frac{nums[t]^{r_t}}{r_t!}$$

之和，最后乘以 $m!$ 即可。

## 3. 动态规划状态设计

为了处理“序列掩码二进制中 $1$ 的个数恰好为 $k$”这一条件，我们用一个整数 `p` 来压缩记录每个数字被取了多少次、以及进位信息。

### 3.1 状态定义

定义 `f(i, j, p, q)`：

- `i`：当前处理到 `nums` 的第 `i` 个下标（从 `0` 到 `n-1`）；
- `j`：当前已经选取的总个数；
- `p`：一个二进制计数器，其第 `t` 位记录了数字 `t` 被取的次数（通过进位累加）；
- `q`：已经处理过的低位中，置位为`1` 的个数（即已经确定出现过的数字个数）。

最终我们需要的是所有 $f(n-1, m, p, q)$ 的和，其中 $q + \text{popcount}(p) = k$。

### 3.2 为什么需要 `p` 和 `q`？

- $p$ 把“每个数字取了几次”压缩到一个整数的二进制位中。例如，数字 $i+1$ 取了 $r$ 次，就相当于给 $p$ 加上 $r \times 2^{i+1}$。
- 但直接加会产生二进制进位，导致高位信息被污染。因此我们采用**逐位处理**：每次只处理最低位，处理完就右移，并用 $q$ 记录已经移出的低位中 $1$ 的个数（即该数字是否出现过）。
- 这样，$p$ 中剩下的高位继续参与后续数字的计数，$q$ 则累计已经确定出现过的数字个数。

## 4. 状态转移

从状态 $f(i, j, p, q)$ 出发，考虑第 $i+1$ 个数字取 $r$ 次（$0 \le r \le m - j$）：

新的总个数：$j + r$

$p$ 的更新：先右移一位，再加上本次取的次数 $r$：

$$p' = \left\lfloor \frac{p}{2} \right\rfloor + r$$

$q$ 的更新：把右移时移出的最低位加到 $q$ 中：

$$q' = q + (p \bmod 2)$$

贡献的乘积因子：$\frac{nums[i+1]^r}{r!}$

因此转移方程为：

$$f(i+1,j+r,p',q') \mathrel{+}= f(i,j,p,q) \times \frac{nums[i+1]^r}{r!}$$

## 5. 初始化

处理第 $0$ 个数字时，$i = 0$，我们可以取 $j$ 个 $\text{nums}[0]$（$0 \le j \le m$）,此时 $p = j$，$q = 0$。于是：

$$f(0, j, j, 0) = \frac{nums[0]^j}{j!}$$

## 6. 最终答案

当处理完所有 $n$ 个数字后（即 $i = n-1$），我们要求总取数个数为 $m$，且序列掩码二进制中 $1$ 的个数恰好为 $k$。总置位个数等于 $q + \text{popcount}(p)$（$\text{popcount}(p)$ 是 $p$ 的二进制中$1$ 的个数）。

因此答案为：

$$\text{ans} = m! \times \sum_{\substack{p, q \\ q + \text{popcount}(p) = k}} f(n-1, m, p, q)$$

## 7. 关键点解释

- $p$ **的本质**：一个压缩的计数器，用二进制位记录每个数字被取了几次。加 $r \times 2^{i+1}$ 就是把 $r$ 加到第 $i+1$ 位上。
- $\lfloor p/2 \rfloor$$p \bmod 2$**为什么用  和** ：为了避免进位污染，逐位处理。每次把最低位移出到 $q$，同时将高位右移，准备处理下一个数字。
- $q$ **的作用**：统计已经处理过的低位中，二进制置位 $1$ 的总个数。
- **初始状态**：只处理第 $0$ 个数字时，可以取任意次数，对应 $p=0, q=0$。
- **最终筛选**：掩码总置位个数 = $q + \text{popcount}(p)$，必须等于 $k$。

## 8. 复杂度

- 状态数：$n$、$m$、$p$、$q$ 四维，其中 $p$ 的范围受 $m,n$ 限制，$q$ 最大不超过 $k$。
- 转移：每个状态枚举选取次数 $r \in [0,m-j]$。
- 总体复杂度约为 $O(n \cdot m^2 \cdot |p| \cdot |q|)$，实际可通过剪枝和限制 $p$ 的范围优化。

## 9. 总结

该算法通过**动态规划 + 二进制进位状态压缩**，巧妙利用整数进位特性，统计序列掩码二进制中恰好$k$ 个置位的合法方案，用低维状态替代高维数组，高效求出所有魔法序列的数组乘积之和。

---

**附代码实现：**

```go
import "math/bits"

func quickmul(x, y, mod int64) int64 {
    res, cur := int64(1), x % mod
    for y > 0 {
        if y & 1 == 1 {
            res = res * cur % mod
        }
        y >>= 1
        cur = cur * cur % mod
    }
    return res
}

func magicalSum(m int, k int, nums []int) int {
    mod := int64(1000000007)
    //1. m！
    fac := make([]int64, m + 1)
    fac[0] = 1
    for i := 1; i <= m; i++ {
        fac[i] = fac[i - 1] * int64(i) % mod
    }
    //2.inv(r!)
    ifac := make([]int64, m+1)
    ifac[0] = 1
    ifac[1] = 1
    for i := 2; i <= m; i++ {
        ifac[i] = quickmul(int64(i), mod - 2, mod)
    }
    for i := 2; i <= m; i++ {
        ifac[i] = ifac[i - 1] * ifac[i] % mod
    }
    //4.第i个元素选取r次，对应的幂次
    numsPower := make([][]int64, len(nums))
    for i := range nums {
        numsPower[i] = make([]int64, m + 1)
        numsPower[i][0] = 1
        for j := 1; j <= m; j++ {
            numsPower[i][j] = numsPower[i][j - 1] * int64(nums[i]) % mod
        }
    }
    //3.初始化dp数组
    f := make([][][][]int64, len(nums))
    for i := range nums {
        f[i] = make([][][]int64, m+1)
        for j := 0; j <= m; j++ {
            f[i][j] = make([][]int64, m * 2 + 1)
            for p := 0; p <= m * 2; p++ {
                //压缩进位计数器,p'=p/2+r,p_max=p/2+m=>p_max=2m
                f[i][j][p] = make([]int64, k + 1)
            }
        }
    }
    //5.DP 初始条件
    for j := 0; j <= m; j++ {
        f[0][j][j][0] = numsPower[0][j] * ifac[j] % mod
    }
    //6.状态转移循环
    for i := 0; i + 1 < len(nums); i++ {//i
        for j := 0; j <= m; j++ {//j
            for p := 0; p <= m * 2; p++ {//p
                for q := 0; q <= k; q++ {//q
                    cur:=f[i][j][p][q]
                    if cur == 0 { continue }
                    //从压缩数据取状态
                    //q代表最低位的置位，在p移除最低置位前将状态保存
                    q2 := p % 2 + q
                    if q2 > k {
                        break
                    }
                    for r := 0; r + j <= m; r++ {//r代表这个置位是否被使用
                        p2 := p / 2 + r//右移将最低置位移除，将当前状态增加到p上等待被q获取
                        //DP本质：旧状态携带前面所有乘积，转移时乘上新一项的因子，得到合并后的新状态。
                        f[i + 1][j + r][p2][q2] += f[i][j][p][q] * numsPower[i + 1][r] % mod * ifac[r] % mod
                        f[i + 1][j + r][p2][q2] %= mod
                    }
                }
            }
        }
    }
    res := int64(0)
    for p := 0; p <= m * 2; p++ {
        for q := 0; q <= k; q++ {
            if bits.OnesCount(uint(p)) + q == k {
                res = (res + f[len(nums) - 1][m][p][q] * fac[m] % mod) % mod
            }
        }
    }
    return int(res)
}
```
