---
title: "第 3 章：验证服务（C-ECHO）"
slug: "di-3-zhang-yan-zheng-fu-wu"
date: 2026-07-03
updated: 2026-08-05
category: "开发日志"
section: "DICOM 网络通信协议速查手册"
source: "https://zcnbjk09hu9v.feishu.cn/wiki/OOS2wvJ7PiG6W9kr0kfchcYvnlc"
source_token: "KizGdpsl3oLJBdx5tSncJAvwnMg"
order: 0
description: "C-ECHO 用于验证 DICOM 通信链路和 SCP 的基本可达性，功能类似于网络中的 ping 命令。"
---
## 1. 服务概述

C-ECHO 用于验证 DICOM 通信链路和 SCP 的基本可达性，功能类似于网络中的 ping 命令。

## 2. 流程图

```
SCU                                     SCP
  |                                        |
  |  1. 已建立 A-ASSOCIATE 关联           |
  |                                        |
  |------ C-ECHO-RQ (0x0030) ------------->|  2. 发送验证请求
  |  Command Set                         |
  |  +--------------------------------+  |
  |  | Command Field = 0x0030         |  |
  |  | Message ID = 1                 |  |
  |  +--------------------------------+  |
  |                                        |  3. SCP 处理：
  |                                        |     - 验证关联上下文
  |                                        |     - 构造响应
  |                                        |
  |<----- C-ECHO-RSP (0x8030) -------------|  4. 返回验证结果
  |  Message ID Being Responded To = 1    |
  |  Status = 0x0000 (成功)               |
  |                                        |
  |  5. SCU 收到响应，验证成功             |
```

💡 失败时检查：关联是否已建立，AET 是否匹配。

## 3. C-ECHO-RQ（请求）

### 3.1 命令集结构

C-ECHO-RQ 的命令集包含以下字段，所有字段均为**隐式 VR、小端序**：

```
C-ECHO-RQ 命令集
├── (0000,0000) Command Group Length (UL)
│   ├── 长度: 4 字节
│   ├── 值: 动态计算
│   └── 说明: 从本字段后到命令集结束的字节数
│
├── (0000,0002) Affected SOP Class UID (UI)
│   ├── 长度: 18 字节
│   ├── 值: 1.2.840.10008.1.1 (含填充)
│   └── 说明: Verification SOP Class 固定值
│
├── (0000,0100) Command Field (US)
│   ├── 长度: 2 字节
│   ├── 值: 0x0030
│   └── 说明: C-ECHO-RQ 固定标识
│
├── (0000,0110) Message ID (US)
│   ├── 长度: 2 字节
│   ├── 值: 递增数字
│   └── 说明: SCU 请求唯一标识，响应需回显
│
└── (0000,0800) Command Data Set Type (US)
    ├── 长度: 2 字节
    ├── 值: 0x0101
    └── 说明: 无数据集
```

> ⚠️ `Affected SOP Class UID` 在 C-ECHO 中固定为 Verification SOP Class UID `1.2.840.10008.1.1`。

## 4. C-ECHO-RSP（响应）

### 4.1 命令集结构

C-ECHO-RSP 的命令集必须包含以下字段：

```
C-ECHO-RSP 命令集
├── (0000,0000) Command Group Length (UL)
│   ├── 长度: 4 字节
│   └── 说明: 动态计算
│
├── (0000,0002) Affected SOP Class UID (UI)
│   ├── 长度: 18 字节
│   ├── 值: 1.2.840.10008.1.1 (含填充)
│   └── 说明: 回显请求中的值
│
├── (0000,0100) Command Field (US)
│   ├── 长度: 2 字节
│   ├── 值: 0x8030
│   └── 说明: C-ECHO-RSP 固定标识
│
├── (0000,0120) Message ID Being Responded To (US)
│   ├── 长度: 2 字节
│   └── 说明: 必须回显请求的 Message ID
│
├── (0000,0800) Command Data Set Type (US)
│   ├── 长度: 2 字节
│   ├── 值: 0x0101
│   └── 说明: 无数据集
│
└── (0000,0900) Status (US)
    ├── 长度: 2 字节
    ├── 值: 0x0000
    └── 说明: 成功
```

## 5. 关键对比

| 对比项 | C-ECHO-RQ | C-ECHO-RSP |
|-|-|-|
| Command Field | 0x0030 | 0x8030 |
| Message ID 标签 | (0000,0110) | (0000,0120) |
| Status | 不包含 | 必须包含 |

## 6. 实现要点

**SCU 端**：

- Message ID 从 1 开始递增，不重复使用

**SCP 端**：

- 收到 C-ECHO-RQ 后立即返回响应
- 不需要访问数据库或执行 I/O 操作
- 响应状态码固定为 0x0000
