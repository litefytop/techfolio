---
title: "第 1 章：DICOM 网络通讯协议 "
slug: "di-1-zhang-dicom-wang-luo-tong-xun-xie-yi"
date: 2026-07-03
updated: 2026-08-12
category: "开发日志"
section: "DICOM 网络通信协议速查手册"
source: "https://zcnbjk09hu9v.feishu.cn/wiki/OJFxwzre0iME6zktm7ncK4wgnSg"
source_token: "TRI6dvccLovRiHx9y7XcyemJnXg"
order: 0
description: "所有 DICOM PDU 共用的头部结构："
---
<title>第 1 章：DICOM 网络通讯协议 </title>

## 1. 协议基础

### 1.1 PDU 结构

所有 DICOM PDU 共用的头部结构：

```
PDU Header
├── PDU-type (1)                    
├── Reserved (1)                    = 0x00
└── PDU-length (4)                  = Body 总长度（大端）
```

> DICOM 中除数据集文本字段外，所有输入均为 ASCII。ASCII 字符不区分大小端。中文等多字节字符只能出现在数据集的文本字段（PN/LO/ST/UT）中，并由 SpecificCharacterSet (0008,0005) 声明其编码。

> **PDU Type**（1 字节）：标识 PDU 类型，见 [附录 A.1](/posts/di-1-zhang-dicom-wang-luo-tong-xun-xie-yi)

### **1.2  TLV 结构**

PDU 内的关联项都遵循以下 TLV 结构：

```
┌───────────────┬───────────────┬────────────────────┬───────────────┐
│ Item Type (1) │ Reserved (1)  │ Value Length (2)   │ Value (VL)    │
└───────────────┴───────────────┴────────────────────┴───────────────┘
```

| 字段 | 大小 | 备注 |
|-|-|-|
| Item Type | 1 字节 | 子项类型标识符 |
| Reserved | 1 字节 | 固定为 `0x00` |
| Value Length | 2 字节 | 大端序 |
| Value | 动态 | 子项载荷 |

### **1.3 PDV 结构**

```
┌─────────────────┬─────────────────┬───────────────┬─────────────────────┐
│ Item Length (4) │ Context ID (1)  │ msgCtrl (1)   │ DIMSE fragment      │
└─────────────────┴─────────────────┴───────────────┴─────────────────────┘
```

| 字段 | 大小 | 备注 |
|-|-|-|
| Item Length | 4 字节 | 大端序 |
| Context ID | 1 字节 | 上下文 ID |
| msgCtrl | 1 字节 | 消息控制字 |
| DIMSE fragment | 动态 | DIMSE 片段 |

### **1.4 通信流程**

```
A-ASSOCIATE-RQ
│
├── A-ASSOCIATE-AC ── P-DATA-TF(c-rq) ── P-DATA-TF(c-rsp)── A-RELEASE-RQ ── A-RELEASE-RP ── TCP FIN
│
└── A-ASSOCIATE-RJ ── TCP FIN
```

> `A-ABORT` 可在任意阶段由任一侧发送，用于异常终止，收到或发送后立即关闭 TCP 连接。

## 2. 关联协商 (A-ASSOCIATE)

### 2.1 A-ASSOCIATE-RQ (关联请求)

```
A-ASSOCIATE-RQ PDU
├── PDU Header (Type=0x01)
│
└── Variable Items (从偏移 74 开始，TLV结构)
    ├── Application Context Item  
    │   ├── Item-type (1)               = 0x10
    │   ├── Reserved  (1)               = 0x00
    │   ├── Value-length (2)            = VL（大端）
    │   └── Application-context-name(VL)= 1.2.840.10008.3.1.1.1
    │
    ├── Presentation Context Item  # 可处理的项目清单，1个或多个
    │   ├── Item-type (1)               = 0x20 #RQ
    │   ├── Reserved  (1)               = 0x00
    │   ├── Value-length (2)            = VL（大端）
    │   ├── Presentation-context-ID (1) = 奇数 (1, 3, 5, ...)
    │   ├── Reserved (3)                = 0x00
    │   └── Sub-Items
    │       ├── Abstract Syntax        
    |       |   ├── Item-type (1)       = 0x30
    │       |   ├── Reserved  (1)       = 0x00
    │       |   ├── Value-length (2)    = VL（大端）
    |       |   ├── Value               = SOP 类 UID
    │       └── Transfer Syntax   #1个或多个 
    |           ├── Item-type (1)       = 0x40
    │           ├── Reserved  (1)       = 0x00
    │           ├── Value-length (2)    = VL（大端）
    |           └── Value               = 传输语法 UID    
    ├── Presentation Context Item ...
    │
    └── User Information Item   # SCU 自身信息
        ├── Item-type (1)               = 0x50
        ├── Reserved  (1)               = 0x00
        ├── Value-length (2)            = VL（大端）
        └── Sub-Items（TLV结构）
            ├── Max PDU Length Item
            │   ├── Item-type (1)       = 0x51
            │   ├── Reserved (1)        = 0x00
            │   ├── Value-length (2)    = 0x04（大端）
            │   └── Value (4)           = SCU 支持的最大 PDU ，最小合法值 为 64KB、0 值非法
            ├── Implementation Class UID Item
            │   ├── Item-type (1)       = 0x52
            │   ├── Reserved (1)        = 0x00
            │   ├── Value-length (2)    = UID 字符串长度（大端）
            │   └── Value (VL)          = SCU 自身的实现类 UID
            └── Implementation Version Name Item（可选）
                ├── Item-type           = 0x55
                ├── Reserved            = 0x00
                ├── Value-length (2)    = 版本名字符串长度（大端）
                └── Value (变长)        = SCU 自身的实现版本号
```

> 所有Item-type见[附录A.2](/posts/di-1-zhang-dicom-wang-luo-tong-xun-xie-yi) , Transfer Syntax 见 [附录A.3](/posts/di-1-zhang-dicom-wang-luo-tong-xun-xie-yi)

> ⚠️ 实现注意事项（多 PC 场景）：
> 
> 1. SCU 可能在 RQ 中对同一抽象语法提出多个 PC，每个 PC 带不同传输语法。
> 2. SCP 应在 AC 中为每个 PC 独立选择并回显一个传输语法。
> 3. 后续 DIMSE 命令（如 C-STORE）使用哪个 PC 由 SCU 决定，其 PDV 中的 Context ID 字段会标明。
> 4. SCP 建议按 Context ID 独立保存每个 PC 选定的传输语法，使用 `map[PresentationContextID]TransferSyntaxUID` 映射，每个奇数 PC-ID 独立绑定传输语法，多 PC 并发场景极易覆盖导致解析错乱。
> 5. 处理 P-DATA-TF 时，根据 PDV 中的 Context ID 查找对应传输语法，再解析数据集。

### 2.2 A-ASSOCIATE-AC (关联接受)

```
A-ASSOCIATE-AC PDU
├── PDU Header (Type=0x02)
│
└── Variable Items
    ├── Application Context Item (0x10)   (同 RQ)
    │
    ├── Presentation Context Item   # 1 个或多个
    │   ├── Item-type (1)              = 0x21 #AC
    │   ├── Reserved (1)               = 0x00
    │   ├── Value-length (2)           = VL（大端）
    │   ├── Presentation-context-ID (1) = RQ 的 PC-ID
    │   ├── Reserved (1)               = 0x00
    │   ├── Result/Reason (1)         
    │   ├── Reserved (1)               = 0x00
    │   └── Transfer Syntax  # 仅当接受时回显，拒绝时忽略
    |           ├── Item-type (1)       = 0x40
    │           ├── Reserved  (1)       = 0x00
    │           ├── Value-length (2)    = VL（大端）
    |           └── Value（VL）         = 传输语法 UID   
    ├── Presentation Context Item...
    │
    └── User Information Item   # SCP 自身信息
```

**Result/Reason 取值（Presentation Context 协商结果）：**

| 值 | 含义 | 说明 |
|-|-|-|
| 0 | Acceptance | 接受此 Presentation Context |
| 1 | User Rejection | 被叫用户拒绝此PC |
| 2 | Provider Rejection - No Reason | 提供者拒绝，未指定原因 |
| 3 | Provider Rejection - Abstract Syntax Not Supported | 不支持请求的 SOP 类 |
| 4 | Provider Rejection - Transfer Syntaxes Not Supported | 不支持请求的传输语法 |

### 2.3 A-ASSOCIATE-RJ (关联拒绝)

```
A-ASSOCIATE-RJ PDU (固定 10 字节)
├── PDU Header (Type=0x03)
├── Reserved (1)                   = 0x00
├── Result (1)                     
├── Source (1)                     
└── Reason (1)                    
```

**字段常量定义：**

| 字段 | 常量名 | 值 | 说明 |
|-|-|-|-|
| Result | `RJResultRejectedPermanent` | 0x01 | 永久拒绝 |
| Result | `RJResultRejectedTransient` | 0x02 | 临时拒绝 |
| Source | `RJSourceServiceUserACSE` | 0x01 | 服务用户（SCU） |
| Source | `RJSourceServiceProviderACSE` | 0x02 | 服务提供者 ACSE（SCP） |
| Source | `RJSourceServiceProviderPresentation` | 0x03 | 服务提供者表示层（SCP） |
| Reason | `RJReasonNoReasonGiven` | 0x01 | 未提供原因 |
| Reason | `RJReasonApplicationContextNotSupported` | 0x02 | 应用上下文不支持 |
| Reason | `RJReasonCallingAETitleNotRecognized` | 0x03 | 调用方 AE 未识别 |
| Reason | `RJReasonCalledAETitleNotRecognized` | 0x04 | 被调用方 AE 未识别 |
| Reason | `RJReasonProtocolVersionNotSupported` | 0x05 | 协议版本不支持 |
| Reason | `RJReasonPDUFormatMalformed` | 0x06 | PDU 格式错误 |
| Reason | `RJReasonResourceLimitation` | 0x07 | 资源限制 |

## 3. 数据传输 (P-DATA-TF)

P-DATA-TF 是 DIMSE 消息的“信封”。

```
P-DATA-TF PDU
├── PDU Header (Type=0x04)                        
└── Presentation Data Value Item （PDV）
    ├── Item length (4)                = VL（大端）
    ├── Presentation Context ID (1)    = 关联协商的 PC-ID（奇数）
    └── DIMSE Message ...            
```

<blockquote><p>DIMSE 命令格式见 [第 2 章：DICOM Message Service Element](/posts/di-2-zhang-dicom-message-service-element)</p></blockquote>

## 4. 释放与中止

### 4.1 A-RELEASE (正常释放)

```
A-RELEASE-RQ / A-RELEASE-RP 均为固定10字节PDU
├── PDU Header (Type=0x05/0x06)
└── Reserved (4)                    = 0x00000000
```

### 4.2 A-ABORT (异常中止)

```
A-ABORT PDU (固定 10 字节)
├── PDU Header (Type=0x07)
├── Abort Source (1)                   = 0x00 (用户) / 0x02 (提供者)
└── Reserved (3)                       = 0x000000
```

## 5. 参考标准

- [DICOM PS3.8 2026c — Network Communication Support for Message Exchange](https://dicom.nema.org/MEDICAL/dicom/current/output/html/part08.html)

# 附录 A：常量速查表

### A.1 PDU 类型

| 常量 | 值 |
|-|-|
| A_ASSOCIATE_RQ | 0x01 |
| A_ASSOCIATE_AC | 0x02 |
| A_ASSOCIATE_RJ | 0x03 |
| P_DATA_TF | 0x04 |
| A_RELEASE_RQ | 0x05 |
| A_RELEASE_RP | 0x06 |
| A_ABORT | 0x07 |

### A.2 Item 类型

| 常量 | 值 |
|-|-|
| ItemTypeApplicationContext | 0x10 |
| ItemTypePresentationContextRQ | 0x20 |
| ItemTypePresentationContextAC | 0x21 |
| ItemTypeAbstractSyntax | 0x30 |
| ItemTypeTransferSyntax | 0x40 |
| ItemTypeUserInfo | 0x50 |
| ItemTypeMaxPDULength | 0x51 |
| ItemTypeImplementationClass | 0x52 |
| ItemTypeImplementationVersion | 0x55 |

### A.3 常用传输语法

| 分类 | 名称 | UID | 说明 |
|-|-|-|-|
| 基础必选（非压缩） | Implicit VR Little Endian | 1.2.840.10008.1.2 | DICOM标准默认传输语法 |
| 基础必选（非压缩） | Explicit VR Little Endian | 1.2.840.10008.1.2.1 | 现代医疗设备主流首选，显式VR可读性强，非压缩场景默认使用 |
| 基础必选（非压缩） | Explicit VR Big Endian | 1.2.840.10008.1.2.2 | Deprecated |
| 无损压缩 | JPEG Lossless (Process 14) | 1.2.840.10008.1.2.4.57 | 临床无损传输标配，兼容性覆盖绝大多数国产/进口设备，不损失诊断图像质量 |
| 无损压缩 | RLE Lossless | 1.2.840.10008.1.2.5 | 行程编码无损压缩，实现成本极低，基础设备、老型号设备广泛支持 |
| 无损压缩 | JPEG 2000 Lossless | 1.2.840.10008.1.2.4.90 | 高压缩率无损压缩，多用于CT、MR等大体积序列传输，高端设备标配 |
| 无损压缩 | Deflated Explicit VR Little Endian | 1.2.840.10008.1.2.1.99 | 基于zlib的通用无损压缩，适配所有DICOM类型，尤其适合非图像文件（结构化报告、工作列表）体积优化 |
| 有损压缩 | JPEG Baseline (Process 1) | 1.2.840.10008.1.2.4.50 | 兼容性最好的有损压缩格式，8位灰度/彩色通用，多用于超声影像、图像预览场景 |
| 有损压缩 | JPEG 2000 Lossy | 1.2.840.10008.1.2.4.91 | 高压缩率有损压缩，压缩比可控，多用于远程会诊、低带宽环境的影像传输 |
