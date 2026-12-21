---
title: "DICOM 网络通信协议速查手册"
slug: "dicom-wang-luo-tong-xin-xie-yi-su-cha-shou-ce"
date: 2026-07-02
updated: 2026-07-22
category: "开发日志"
section: "开发日志"
source: "https://zcnbjk09hu9v.feishu.cn/wiki/WYpww3XM7ieQF3kxEoGchU3tnif"
source_token: "CucEdOvD7oXAVVxugWvc9VyjnPc"
order: 0
description: "本手册专注于 DICOM 标准中专门定义网络通信的两个部分："
---
本手册专注于 DICOM 标准中专门定义网络通信的两个部分：

- **PS3.7：消息交换**：定义了设备之间交换“消息”的规则，包括 DIMSE 服务（如存储、查询、回声命令），以及建立和释放关联的规则。
- **PS3.8：网络通信支持**：定义了底层数据传输的格式和协议，也就是我们手册重点要讲的 **PDU（协议数据单元）** 结构，它确保消息能在网络上高效、有序地传输。
