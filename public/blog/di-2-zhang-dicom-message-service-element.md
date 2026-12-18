---
title: "第 2 章：DICOM Message Service Element"
slug: "di-2-zhang-dicom-message-service-element"
date: 2026-07-02
updated: 2026-08-05
category: "开发日志"
section: "DICOM 网络通信协议速查手册"
source: "https://zcnbjk09hu9v.feishu.cn/wiki/WRF4wbGWEikw4hkEHO1cLLtnn3c"
source_token: "ESSkdatL8oCBfmx4RfecGR4xnHf"
order: 0
description: "一个 DIMSE 消息由一个或多个 PDV 组成："
---
## 1. DIMSE 消息结构

一个 DIMSE 消息由一个或多个 PDV 组成：

\- **第一个 PDV**：总是命令集（msgCtrl Bit 0 = 1）

\- **后续 PDV**（可选）：如果数据集存在，则后续所有 PDV 都是数据集（msgCtrl Bit 0 = 0）

- 顺序：先命令集，后数据集
- 结束标识：最后一个 PDV 的 msgCtrl Bit 1 = 1

**命令集**

- Tag 固定组 (0000,xxxx)
- 强制隐式 VR、小端序
- 首元素 (0000,0000) Command Group Length

> ⚠️ 命令集始终用 Implicit VR LE 编码

```
命令集元素
├── Tag (4)              # 组号+元素号，小端序
├── Value Length (4)     # 值的字节数，小端序
└── Value (VL)           # 元素值
```

**数据集**

- Tag 非 0000 组
- VR 由协商的传输语法决定

结构分为两种情况：

### **隐式 VR**

```
数据集元素（隐式 VR）
├── Tag (4)              # 组号+元素号
├── Value Length (4)     # 值的字节数
└── Value (VL)           # 由 VR 决定的类型
```

### **显式 VR**

```
数据集元素（显式 VR）
├── Tag (4)              # 组号+元素号
├── VR (2)               # 两个 ASCII 字符
├── Reserved (0 或 2)    # 短 VR 无保留，长 VR 有 2 字节保留
├── Value Length (2 或 4) # 短 VR 2 字节，长 VR 4 字节
└── Value (VL)           # 由 VR 决定
```

## **数据流向**

```
server 收到 P-DATA-TF PDU
    │
    ├── 1. 解析 PDU 头部
    │
    ├── 2. 提取 PDV 项
    │   └── PDV Item
    │       ├── Item Length (4)  # 大端
    │       ├── Context ID (1)   # 固定奇数
    │       └── Presentation Data Value
    │           ├── msgCtrl (1)  # 分片控制位
    │           └── DIMSE fragment
    │
    ├── 3. 读取 msgCtrl
    │   ├── Bit 0 = 1 → 命令集 → 进入命令集处理
    │   └── Bit 0 = 0 → 数据集 → 追加到当前 DIMSE 消息的待处理缓冲区
    │
    └── 4. 命令集处理（路由）
        ├── 解析 Command Field (0000,0100)
        ├── 根据命令字段路由到具体业务
        └── 业务模块处理完成后返回响应
```

**MsgCtrl 位定义**

| Bit | 值 0 | 值 1 |
|-|-|-|
| Bit 0 | 数据集 | 命令集 |
| Bit 1 | 待续（后续还有片段） | 结束（最后片段） |

## 3. 状态机核心规则

```
IDLE
├── 收到 MsgCtrl bit 0 = 1       → 缓存命令集，保存 ctxID，→ WAITING_DATA
├── 收到 MsgCtrl bit 0 = 0       → ABORT（IDLE 态不可能先收到数据集）

WAITING_DATA
├── 收到 MsgCtrl bit 0 = 1       → 上一条消息无数据集，先处理上一条，再缓存新命令集 → WAITING_DATA
├── 收到 MsgCtrl bit 0 = 0, bit 1 = 0 → 追加数据集片段 → WAITING_DATA
└── 收到 MsgCtrl bit 0 = 0, bit 1 = 1 → 追加数据集，消息完整，处理请求 → IDLE
```

## 4. 参考标准

- [DICOM PS3.7 2026c — Message Exchange](https://dicom.nema.org/MEDICAL/dicom/current/output/html/part07.html)

## 附录 A：DICOM Explicit  VR 速查表

> VR（Value Representation）：数据类型标识。
> 
> VL（Value Length）：Value 字段的字节数。

 **短 VR（2 字节 VL 字段，小端序）**

| VR | 全称 | VL 字节序规则 | VL | 说明 |
|-|-|-|-|-|
| UL | Unsigned Long | 动态 | 4 Byte | 无符号长整型 |
| US | Unsigned Short | 动态 | 2 Byte | 无符号短整型 |
| SL | Signed Long | 动态 | 4 Byte | 有符号长整型 |
| SS | Signed Short | 动态 | 2 Byte | 有符号短整型 |
| UI | Unique Identifier | 动态 | ≤64 Byte | UID 唯一标识，值字节必须偶数，奇数末尾补 0x00 |
| AE | Application Entity | 动态 | ≤16 Byte | AE 设备名称 |
| DA | Date | 动态 | 8 Byte | 日期 YYYYMMDD |
| TM | Time | 动态 | ≤16 Byte | 时间 HHMMSS.fff |
| DT | Date Time | 动态 | ≤26 Byte | 日期时间 |
| PN | Person Name | 动态 | 每组≤64 Byte | 患者姓名 |
| LO | Long String | 动态 | ≤64 字符 | 长字符串 |
| SH | Short String | 动态 | ≤16 字符 | 短字符串 |
| ST | Short Text | 动态 | ≤1024 字符 | 短文本 |
| LT | Long Text | 动态 | ≤10240 字符 | 长文本 |
| UT | Unlimited Text | 动态 | 动态 | 无长度限制文本 |
| UC | Unlimited Characters | 动态 | 动态 | 不限字符文本 |
| UR | URI/URL | 动态 | 动态 | 网络链接地址 |
| CS | Code String | 动态 | ≤16 Byte | 编码标识（模态 / 状态） |
| IS | Integer String | 动态 | ≤12 Byte | 数字字符串 |
| DS | Decimal String | 动态 | ≤16 Byte | 小数字符串 |
| FD | Double Float | 动态 | 8 Byte | 双精度浮点 |
| FL | Single Float | 动态 | 4 Byte | 单精度浮点 |
| AT | Attribute Tag | 动态 | 4 Byte | DICOM 标签 (组，元素) |
| SV | Signed Very Long | 动态 | 8 Byte | 有符号超长整型 |
| UV | Unsigned Very Long | 动态 | 8 Byte | 无符号超长整型 |

 **长 VR（4 字节 VL 字段，大端序）**

| VR | 全称 | VL 字节序规则 | VL | 说明 |
|-|-|-|-|-|
| OB | Other Byte | 大端 | 动态 | 8 位原始像素字节流 |
| OW | Other Word | 大端 | 动态 | 16 位像素数据流 |
| OL | Other Long | 大端 | 动态 | 32 位原始长数据 |
| OD | Other Double | 大端 | 动态 | 双精度原始二进制 |
| OF | Other Float | 大端 | 动态 | 单精度原始二进制 |
| OV | Other Very Long | 大端 | 动态 | 超长原始二进制 |
| SQ | Sequence of Items | 大端 | 动态 | 嵌套子数据集序列 |
| UN | Unknown | 大端 | 动态 | 未知类型原始数据 |

## **附录 B：命令集字段列表**

| 标签 | 名称 | VR | 说明 |
|-|-|-|-|
| (0000,0000) | Command Group Length | UL | 命令集总长度 |
| (0000,0002) | Affected SOP Class UID | UI | 操作的 SOP 类 |
| (0000,0100) | Command Field | US | 命令类型 |
| (0000,0110) | Message ID | US | 消息标识号 |
| (0000,0120) | Data Set Type | US | 0x0102=有数据集，0x0101=无 |
| (0000,0700) | Priority | US | 0x0002=低，0x0000=中，0x0001=高 |
| (0000,0800) | Data Set Identifier | UI | 数据集标识 |
| (0000,1000) | Affected SOP Instance UID | UI | 对象实例 UID |
| (0000,1020) | Move Originator AE Title | AE | C-MOVE 发起方 |
| (0000,1030) | Move Destination AE Title | AE | C-MOVE 目标 |
| (0000,0900) | Status | US | 响应状态码 |
