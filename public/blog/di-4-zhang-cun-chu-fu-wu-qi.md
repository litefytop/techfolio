---
title: "第 4 章：存储服务器（C-STORE）"
slug: "di-4-zhang-cun-chu-fu-wu-qi"
date: 2026-07-03
updated: 2026-08-05
category: "开发日志"
section: "DICOM 网络通信协议速查手册"
source: "https://zcnbjk09hu9v.feishu.cn/wiki/PCa4wT7vDijuaOkdjdlcteWcnEg"
source_token: "NDsQdVM05oofbCxkIz2cPqy7nNh"
order: 0
description: "C-STORE 服务用于将 DICOM 对象从 SCU（模态设备）传输并存储到 SCP（PACS/RIS）。"
---
## 1. 服务概述

C-STORE 服务用于将 DICOM 对象从 SCU（模态设备）传输并存储到 SCP（PACS/RIS）。

## 2. 流程图

```
SCU                                     SCP
  |                                        |
  |------ C-STORE-RQ (0x0001) ------------>|  发送存储请求
    1. 接收 C-STORE-RQ
            ↓
    2. 验证命令集（SOP Class/Instance UID 有效性）
            ↓
    3. 解析数据集（仅提取元数据用于路径构建，不修改像素）
            ↓
    4. 构建存储路径
            ↓
    5. 保存 DICOM 文件（直接写入原始字节流，不重新编码）
            ↓
    6. 返回 C-STORE-RSP
  |<----- C-STORE-RSP (0x8001) ------------|  返回存储结果
  |  Status = 0x0000 (成功)               |
```

💡 失败时检查：Presentation Context 是否包含正确的 SOP Class/传输语法，存储路径是否有写入权限。SOP Class参考[附录 A：常用 SOP Class UID 速查表](/posts/fu-lu-a-chang-yong-sop-class-uid-su-cha-biao)

## 3. C-STORE-RQ（请求）

### 3.1 命令集结构

C-STORE-RQ 的命令集包含以下字段，按 Tag 元素连续拼接，所有字段均为**隐式 VR、小端序**：

```
C-STORE-RQ 命令集
├── (0000,0000) Command Group Length (UL)
│   ├── 长度: 4 字节
│   ├── 值: 动态计算
│   └── 说明: 从本字段后到命令集结束的字节数
│
├── (0000,0002) Affected SOP Class UID (UI)
│   ├── 长度: 变长（≤64字节）
│   ├── 值: 见附录A：常用SOP Class UID速查表
│   └── 说明: 要存储的 SOP 类 UID
│
├── (0000,0100) Command Field (US)
│   ├── 长度: 2 字节
│   ├── 值: 0x0001
│   └── 说明: C-STORE-RQ 固定标识
│
├── (0000,0110) Message ID (US)
│   ├── 长度: 2 字节
│   ├── 值: 递增数字
│   └── 说明: SCU 请求唯一标识，响应需回显
│
├── (0000,0700) Priority (US)
│   ├── 长度: 2 字节
│   ├── 值: 0x0000（中）/ 0x0001（高）/ 0x0002（低）
│   └── 说明: 操作优先级
│
├── (0000,0800) Command Data Set Type (US)
│   ├── 长度: 2 字节
│   ├── 值: 0x0102
│   └── 说明: 有数据集
│
├── (0000,1000) Affected SOP Instance UID (UI)
│   ├── 长度: 变长（≤64字节）
│   ├── 值: 如 1.2.840.12345.1.2.3
│   └── 说明: 要存储的 SOP 实例 UID
│
└── (0000,1030) Move Originator AET (AE) [可选]
    ├── 长度: ≤16 字节
    ├── 值: 由 SCU 提供
    └── 说明: C-MOVE 场景下使用，C-STORE 直传场景忽略
```

### 3.2 数据集

C-STORE-RQ 的数据集包含完整 DICOM 对象，核心字段如下：

```
数据集 (DICOM 对象)
│
├── 编码定义
│   └── (0008,0005) SpecificCharacterSet
│       ├── 长度: 变长
│       ├── 值: "GB18030" / "ISO_IR 192"（UTF-8） ...
│       └── 说明: 全局文本字符集标识，为空时默认 ASCII，中文设备不处理会出现姓名乱码
│
├── 患者信息
│   ├── (0010,0010) PatientName
│   │   ├── 长度: 变长（≤64字符）
│   │   ├── 值: 患者姓名
│   │   └── 说明: 用于生成存储目录名
│   │
│   └── (0010,0020) PatientID
│       ├── 长度: 变长
│       ├── 值: 患者 ID
│       └── 说明: 用于唯一标识患者
│
├── 检查信息
│   ├── (0008,0020) StudyDate
│   │   ├── 长度: 8 字节
│   │   ├── 值: "20240115"
│   │   └── 说明: 用于按日期分目录存储
│   │
│   └── (0020,000D) StudyInstanceUID
│       ├── 长度: 变长（≤64字节）
│       ├── 值: DICOM UID
│       └── 说明: 检查唯一标识
│
├── 序列信息
│   ├── (0008,0060) Modality
│   │   ├── 长度: 变长（≤16字节）
│   │   ├── 值: "CT" / "MR" / "DX" 等
│   │   └── 说明: 设备类型
│   │
│   └── (0020,000E) SeriesInstanceUID
│       ├── 长度: 变长（≤64字节）
│       ├── 值: DICOM UID
│       └── 说明: 序列唯一标识
│
├── SOP 信息
│   ├── (0008,0016) SOPClassUID
│   │   ├── 长度: 变长（≤64字节）
│   │   ├── 值: DICOM UID
│   │   └── 说明: 必须与命令集 (0000,0002) 一致
│   │
│   └── (0008,0018) SOPInstanceUID
│       ├── 长度: 变长（≤64字节）
│       ├── 值: DICOM UID
│       └── 说明: 必须与命令集 (0000,1000) 一致
│
└── 像素数据
    ├── (0028,0010) Rows
    │   ├── 长度: 2 字节
    │   ├── 值: 图像行数
    │   └── 说明: 图像高度
    │
    ├── (0028,0011) Columns
    │   ├── 长度: 2 字节
    │   ├── 值: 图像列数
    │   └── 说明: 图像宽度
    │
    └── (7FE0,0010) PixelData
        ├── 长度: 变长（取决于图像大小）
        ├── 值: 原始像素字节流
        └── 说明: 传输语法由关联协商决定
```

⚠️ 关键点：数据集中的 `SOPClassUID (0008,0016)` 和 `SOPInstanceUID (0008,0018)` 必须与命令集中的 `Affected SOP Class UID / Affected SOP Instance UID` 一致。不匹配直接返回 0xA900

## 4. C-STORE-RSP（响应）

### 4.1 命令集结构

C-STORE-RSP 的命令集必须包含以下字段：

```
C-STORE-RSP 命令集
├── (0000,0000) Command Group Length (UL)
│   ├── 长度: 4 字节
│   └── 说明: 动态计算
│
├── (0000,0002) Affected SOP Class UID (UI)
│   ├── 长度: 变长（≤64字节）
│   └── 说明: 必须回显请求中的值
│
├── (0000,0100) Command Field (US)
│   ├── 长度: 2 字节
│   ├── 值: 0x8001
│   └── 说明: C-STORE-RSP 固定标识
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
├── (0000,0900) Status (US)
│   ├── 长度: 2 字节
│   └── 说明: 状态码（见 5）
│
└── (0000,1000) Affected SOP Instance UID (UI)
    ├── 长度: 变长（≤64字节）
    └── 说明: 必须回显请求中的值
```

### 4.2 数据集

C-STORE-RSP **不包含**数据集。

## 5. 状态码

| 状态码 | 含义 | 说明 |
|-|-|-|
| 0x0000 | 成功 | 对象已成功存储 |
| 0x0001 | 成功，有警告 | 已存储，存在非关键问题 |
| 0xB000 | SOP 类不支持 | 不在支持的列表中 |
| 0xB007 | PC 被整体拒绝、PC 接受但未选中该传输语法 | 未被协商接受 |
| 0xA700 | 存储失败 | 磁盘空间不足、无写入权限等 |
| 0xA900 | 请求无法识别 | SOP Instance UID 无效或缺失 |
| 0xC000 | 操作失败 | 一般性错误 |

## 6. 常见问题

| 现象 | 原因 | 解决方案 |
|-|-|-|
| 返回 0xA700 | 磁盘空间不足或无写入权限 | 检查容量，授予 0755 权限 |
| 返回 0xB000 | SOP Class 未协商 | 补充到 Presentation Context 白名单 |
| 返回 0xB007 | 传输语法未协商 | 加入 Implicit/Explicit VR 白名单 |
| 返回 0xA900 | SOP Instance UID 为空 | 校验命令集完整性 |
| 文件无法解析 | 修改了像素数据 | 直接保存原始字节，不修改 |
| PatientName 乱码 | 提前将二进制转 string | 保持 `[]byte`，路径构建时才解码 |
