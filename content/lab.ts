// 算法可视化（Lab）展示数据：主页 LAB 入口、/lab 索引与 /lab/[id]/ 单个演示页共用，组件里不硬编码文案。
// 一个算法一个页面：/lab/ 列演示卡，/lab/<id>/ 是该演示的独立展示页（站内 React 组件直接渲染）。
// 演示本体是 components/lab/demos/ 下的 React 客户端组件（按演示 id 作用域隔离样式，全屏用 Fullscreen API）；
// 文档不搬家：原理推导仍在 /notes，演示只负责把过程一步一步跑出来。

/** 「说明」Popover 卡片里的算法速览 */
export interface LabIntro {
  /** 这个算法解决什么问题 */
  problem: string
  /** 核心思想（一两句话） */
  idea: string
  /** 时间 / 空间复杂度 */
  complexity: string
  /** 常见易错点 */
  pitfalls: string[]
}

export interface LabDemo {
  id: string
  no: string
  name: string
  /** 卡片右上角的短分类 */
  kicker: string
  /** 一句话说清演示什么 */
  tagline: string
  /** 演示里值得看的几个点 */
  points: string[]
  tags: string[]
  /** 对应的算法文档：/notes/<slug>/ 的具体小节（每个演示都有同名文档） */
  note: { href: string }
  /** 演示页「说明」按钮弹窗里的简短说明 */
  intro: LabIntro
}

/** 单个演示的展示页路径（/lab/<id>/，静态导出后为 /lab/<id>/index.html） */
export function labPageHref(id: string): string {
  return `/lab/${id}/`
}

export function getLabDemo(id: string): LabDemo | undefined {
  return LAB_DEMOS.find((d) => d.id === id)
}

export const LAB_DEMOS: LabDemo[] = [
  {
    id: 'kmp',
    no: '01',
    name: 'KMP 字符串匹配可视化',
    kicker: '字符串算法',
    tagline: '先构建 next（pi）数组，再演示匹配过程：主串指针 i 只前进不回退，失配时 j ← pi[j-1]。',
    points: [
      '两步走：构建 next（pi）数组 → 匹配过程，可随时回退重看',
      '单步 / 自动播放 / 拖进度条，四档倍速',
      '可替换主串与模式串，支持重叠匹配与多组示例',
    ],
    tags: ['前缀函数', 'O(n + m)', '单步 · 播放 · 变速'],
    note: { href: '/notes/kmp/' },
    intro: {
      problem: '在主串里找出模式串出现的位置。朴素匹配每次失配都要把主串指针回退，最坏要 O(n × m)。',
      idea: '先对模式串求 next（pi）数组：pi[i] 是最长相等前后缀的长度。匹配时主串指针 i 只前进不回退，失配就令 j = pi[j-1] 跳过已经确定匹配不上的部分。',
      complexity: '预处理 O(m) + 匹配 O(n) = O(n + m)；空间 O(m) 存 pi 数组。',
      pitfalls: [
        '失配回退是 j = pi[j - 1]，回退后用同一个 i 继续比较新位置',
        'j 走到 m 表示匹配成功；要找下一处匹配（允许重叠）应令 j = pi[j - 1]',
        'pi 数组的下标从 0 开始，j 表示的是「前一个位置」的最长相等前后缀长度',
      ],
    },
  },
  {
    id: 'two-way',
    no: '02',
    name: 'Two-Way 字符串匹配可视化',
    kicker: '字符串算法',
    tagline:
      '先用最大后缀定切点 cutPos 与周期 period，搜索时先向右扫右串、再从右向左扫左串：右串失配小步跳，左扫结束大步跳一个周期。',
    points: [
      '预处理：两个最大后缀候选 → 切点与周期 → 真 / 假分支判定',
      '搜索：窗口 window、扫描位 scanPos、memory 记忆逐步跟踪',
      '支持真分支（有周期）与假分支（无周期）两组示例，单步 / 播放 / 变速',
    ],
    tags: ['最大后缀', '真 / 假分支', 'O(n + m)'],
    note: { href: '/notes/two-way/' },
    intro: {
      problem: '在主串中高效查找模式串的出现位置，并且比 KMP 更省额外空间（glibc 等标准库的字符串查找就用的它）。',
      idea: '先找模式串的两个「最大后缀」候选，定出切点 cutPos 与周期 period（区分有周期的真分支、无周期的假分支）。搜索时窗口向右滑动：先向右扫右半段（失配只小步跳），再从右向左扫左半段（扫完整个窗口就按周期大步跳）。',
      complexity: '预处理 O(m)，搜索 O(n + m)，额外空间 O(1)（只存切点与周期等常数个变量）。',
      pitfalls: [
        '求最大后缀时遇到相等字符要按规则继续比较，才能保证临界点正确',
        '右扫失配只挪一小步，左扫完成才跳一个 period，两段位移规则不要混',
        'memory 记录上一窗口左半段已确认匹配的信息，用来跳过必然匹配的字符',
      ],
    },
  },
  {
    id: 'binary-search',
    no: '03',
    name: '二分查找可视化',
    kicker: '查找算法',
    tagline: '在有序数组上维护闭区间 [lo, hi]，每轮比较中点 mid 与目标值，一次比较就把查找范围砍掉一半。',
    points: [
      '闭区间 [lo, hi]：命中 / 目标偏大移 lo / 目标偏小移 hi 三种分支逐步展示',
      '每轮区间长度减半，O(log n) 的由来一眼可见',
      '可替换数组与目标值，支持命中、不存在、右边界、单元素、负数等示例',
    ],
    tags: ['有序数组', 'O(log n)', '单步 · 播放 · 变速'],
    note: { href: '/notes/binary-search/' },
    intro: {
      problem: '在一个有序数组里快速找到目标值的下标，找不到时返回 -1。',
      idea: '维护答案所在的闭区间 [lo, hi]，每轮取中点 mid：相等就命中返回；a[mid] 偏小说明目标只能在右半边，令 lo = mid + 1；a[mid] 偏大则令 hi = mid - 1。',
      complexity: '时间 O(log n)，空间 O(1)（迭代写法）。',
      pitfalls: [
        '开闭区间要前后统一：这里是闭区间，循环条件 lo <= hi，缩范围时 lo = mid + 1 / hi = mid - 1',
        'mid 写成 lo + (hi - lo) / 2，避免 lo + hi 溢出',
        '前提是数组有序；有重复元素时不一定返回最左 / 最右那个',
      ],
    },
  },
  {
    id: 'quick-sort',
    no: '04',
    name: '快速排序可视化',
    kicker: '排序算法',
    tagline: '选末尾元素作为基准 pivot，用 Lomuto 划分把小于 pivot 的元素换到左边，pivot 归位后再对左右两段递归。',
    points: [
      'Lomuto 划分：i 指向「小于区」末尾，j 从区间头扫到 pivot 前',
      '每轮划分后 pivot 落到最终位置，已归位标记保持单调',
      '可替换数组，支持经典、逆序、已排序、含重复与较长数组',
    ],
    tags: ['分治', '原地排序', '平均 O(n log n)'],
    note: { href: '/notes/quick-sort/' },
    intro: {
      problem: '把一个数组原地排成升序，平均时间复杂度 O(n log n)，常数小、缓存友好。',
      idea: '分治：取一个基准 pivot，划分（partition）后让左边都小于 pivot、右边都不小于 pivot，pivot 落到最终位置，再递归处理左右两段。',
      complexity: '平均时间 O(n log n)，最坏 O(n²)；空间 O(log n) 递归栈（原地划分）。',
      pitfalls: [
        '已排序或逆序数组 + 固定取末尾为基准会退化成 O(n²)，随机选 pivot 或三数取中可避免',
        'Lomuto 划分里 i 的推进时机、最后把 pivot 换到 i + 1 的位置容易写错',
        '比较用 < 还是 <= 会影响有大量重复元素时的划分是否平衡',
      ],
    },
  },
  {
    id: 'merge-sort',
    no: '05',
    name: '归并排序可视化',
    kicker: '排序算法',
    tagline: '先不断把区间对半劈开直到只剩一个元素，再用辅助数组把左右两段有序序列合并回来。',
    points: [
      '自顶向下拆分 → 递归到底 → 向上合并，递归栈实时显示',
      '辅助数组 buf + 双指针：每次从左右两段头部取较小者',
      '可替换数组，支持经典、逆序、已排序、含重复与奇数个示例',
    ],
    tags: ['分治', '稳定排序', 'O(n log n)'],
    note: { href: '/notes/merge-sort/' },
    intro: {
      problem: '稳定地把数组排序，并且无论输入长什么样都保持 O(n log n)。',
      idea: '分治：把区间对半拆到长度为 1（天然有序），合并时用两个指针从左右两段头部取较小者放进辅助数组，再整段拷回原数组。',
      complexity: '时间 O(n log n)（拆 log n 层，每层合并 O(n)），空间 O(n) 辅助数组 + O(log n) 递归栈。',
      pitfalls: [
        '合并时一侧先取完，另一侧剩余元素要整段拷回',
        'mid = (lo + hi) / 2、右段起点 mid + 1 的边界容易写混',
        '要保证稳定：相等元素优先取左半段',
      ],
    },
  },
  {
    id: 'sliding-window',
    no: '06',
    name: '滑动窗口 · 最长无重复子串',
    kicker: '双指针',
    tagline: '右指针 r 不断扩张窗口，遇到重复字符就移动左指针 l 收缩，窗口内始终没有重复字符。',
    points: [
      'l / r 双指针 + 窗口内字符计数表，扩张与收缩一目了然',
      '每一步用窗口长度更新答案，O(n) 均摊分析',
      '可替换字符串，支持 abcabcbb、pwwkew、全相同、含空格等示例',
    ],
    tags: ['双指针', '滑动窗口', 'O(n)'],
    note: { href: '/notes/sliding-window/' },
    intro: {
      problem: '求字符串里「最长的不含重复字符的连续子串」的长度（LeetCode 3）。',
      idea: '窗口 [l, r] 始终维持无重复：r 右移把字符加入窗口，若它已出现过就不断右移 l 从左侧删字符，直到窗口里没有重复；每步用窗口长度更新最长值 best。',
      complexity: '时间 O(n)——l 和 r 各自最多右移 n 次；空间 O(字符集大小)。',
      pitfalls: [
        '收缩窗口时哈希表里的计数要同步减回去，只减到 0 才算真正离开窗口',
        '窗口长度是 r - l + 1，别漏掉最后一次 best 更新',
        '题目求的是「子串」（连续），不是「子序列」',
      ],
    },
  },
  {
    id: 'reverse-linked-list',
    no: '07',
    name: '反转链表可视化',
    kicker: '链表',
    tagline: '用 prev / curr / next 三个指针沿链表走一遍：先记住下一个节点，再把 curr.next 掉头指向 prev。',
    points: [
      '三指针 prev / curr / next 分层标注，next 箭头方向变化清晰可见',
      '原地反转，不新建节点，O(n) 时间 O(1) 空间',
      '可替换链表，支持单节点、两节点、含重复值与较长链表',
    ],
    tags: ['链表', '三指针', 'O(n) · O(1)'],
    note: { href: '/notes/reverse-linked-list/' },
    intro: {
      problem: '把单链表原地反转：原来的尾节点变成头节点，每个节点的 next 指向原来的前驱（LeetCode 206）。',
      idea: '遍历时维护三个指针：prev 是已反转部分的头，curr 是当前待处理节点，next 先暂存 curr.next 防止断链；然后让 curr.next = prev，三个指针整体前移一步。',
      complexity: '时间 O(n) 遍历一次，空间 O(1) 只用几个指针（迭代写法）。',
      pitfalls: [
        '反转前一定要先保存 next，否则后面的链表就找不到了',
        '循环结束时 curr 为 null，新的头节点是 prev 而不是 curr',
        '空链表要单独返回 null；返回值是 prev',
      ],
    },
  },
  {
    id: 'bfs',
    no: '08',
    name: 'BFS 广度优先搜索 · 网格最短路',
    kicker: '图 · 搜索',
    tagline: '从起点一圈一层地向外扩散，第一次到达终点时走过的步数，就是无权网格里的最短路径。',
    points: [
      '队列逐层扩散：入队、出队、发现邻居的顺序实时可见',
      'dist 记录步数，终点被发现后高亮整条最短路径',
      '可编辑网格（# 墙 / . 空地 / S 起点 / E 终点），含无解示例',
    ],
    tags: ['队列', '无权最短路', 'O(V + E)'],
    note: { href: '/notes/bfs/' },
    intro: {
      problem: '在网格迷宫（只能上下左右走、不能穿墙）里，求从起点 S 到终点 E 的最少步数。',
      idea: '用队列做广度优先搜索：起点入队，每次弹出队头，把它四周还没访问过的空地入队并记 dist = 当前 + 1。节点按距离从小到大出队，所以终点第一次被访问时的距离就是最短距离。',
      complexity: '时间 O(行 × 列)，每个格子最多进出队一次；空间 O(行 × 列) 存 dist / parent 与队列。',
      pitfalls: [
        '入队时就标记已访问，否则同一个格子会被重复入队',
        '终点可能被墙围住不可达，要正确给出无解结果',
        '网格只有上下左右四个方向，注意越界与墙壁判断',
      ],
    },
  },
  {
    id: 'topological-sort',
    no: '09',
    name: '拓扑排序可视化 · Kahn 算法',
    kicker: '图 · 拓扑排序',
    tagline: '不断把入度为 0 的节点放进队列并删掉它的出边；如果最后输出的节点数少于总数，说明图里有环。',
    points: [
      '入度徽标随删边实时更新，队列与输出序列并排展示',
      '支持边列表输入（A -> B），自动分层布局，支持判环',
      '预设课程安排、四节点菱形、依赖链、存在环等示例',
    ],
    tags: ['Kahn 算法', '入度队列', '判环'],
    note: { href: '/notes/topological-sort/' },
    intro: {
      problem: '给有向无环图（DAG）的节点排一个线性顺序，使每条边 u → v 中 u 都排在 v 前面（课程先修、任务依赖）。',
      idea: 'Kahn 算法：统计每个节点的入度，先把所有入度为 0 的节点入队；反复取出队头加入结果序列，并把它的出边删掉（邻居入度减 1），邻居入度变成 0 就入队。',
      complexity: '时间 O(V + E)，每个节点和每条边各处理一次；空间 O(V + E) 存图与队列。',
      pitfalls: [
        '最后输出节点数少于总节点数说明有环，剩余节点无法排序',
        '图可能有多个合法拓扑序，队列顺序不同结果不同',
        '同一对节点之间重复的边要去重，否则入度会算多',
      ],
    },
  },
  {
    id: 'dijkstra',
    no: '10',
    name: 'Dijkstra 最短路径可视化',
    kicker: '图 · 最短路',
    tagline: '每轮从未锁定的节点里挑 dist 最小的并锁定，再用它去松弛邻居的估计距离；边权非负时结果一定正确。',
    points: [
      'dist 数组、已锁定节点与最短路树同步高亮',
      '逐条边展示松弛：cand = dist[u] + w 与旧值比较',
      '支持自定义无向带权边与起点，含经典图、不可达节点示例',
    ],
    tags: ['贪心', '松弛', 'O(V²) 朴素版'],
    note: { href: '/notes/dijkstra/' },
    intro: {
      problem: '求带权图中单个起点到其它所有节点的最短路径长度（边权非负；演示里是双向可走的无向图）。',
      idea: '贪心 + 松弛：维护每个节点的估计距离 dist。每轮从未锁定节点里选 dist 最小的 u 并锁定（它已经最短），再遍历 u 的邻居 v，若 dist[u] + w(u, v) < dist[v] 就更新 dist[v] 和前驱。',
      complexity: '朴素实现 O(V²)（每轮线性找最小 + 松弛出边）；优先队列优化后 O((V + E) log V)。',
      pitfalls: [
        '边权不能为负，否则「先锁定即最短」失效（改用 Bellman-Ford / SPFA）',
        '每轮必须跳过已锁定节点，且选的是未锁定里 dist 最小的那个',
        '不可达节点 dist 保持 ∞，不要拿 ∞ 去参与候选值比较',
      ],
    },
  },
  {
    id: 'knapsack',
    no: '11',
    name: '0-1 背包动态规划可视化',
    kicker: '动态规划',
    tagline: 'dp[i][j] 表示只看前 i 件物品、容量为 j 时的最大价值；每格在「不选第 i 件」和「选第 i 件」里取较大者。',
    points: [
      '二维 DP 表逐格填写，正上方 / 左上方来源格高亮',
      '填表结束后从右下角回溯，标出最终选中的物品',
      '可自定义重量、价值与容量，含经典、小容量、容量为 0 示例',
    ],
    tags: ['二维 DP', 'O(n × W)', '回溯选物品'],
    note: { href: '/notes/knapsack/' },
    intro: {
      problem: '有 n 件物品，每件有重量 w 和价值 v，背包容量为 W，每件最多选一次，求能装下的最大总价值。',
      idea: '定义 dp[i][j] = 只考虑前 i 件物品、容量为 j 时的最大价值。不选第 i 件：dp[i-1][j]；选它（j ≥ w）：dp[i-1][j-w] + v，两者取 max。填完表右下角就是答案，再从右下角倒推即可知道选了哪些物品。',
      complexity: '时间 O(n × W)，空间 O(n × W)；一维滚动数组倒序更新可把空间压到 O(W)。',
      pitfalls: [
        '转移必须来自上一行 i - 1（每件只能用一次）；一维写法容量要倒序遍历',
        'j < w 时放不下，只能继承正上方的值',
        '边界 dp[0][j] = 0、dp[i][0] = 0 要先初始化好',
      ],
    },
  },
]
