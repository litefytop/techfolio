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

|章节|概览|
|---|---|
|[第 1 章：DICOM 网络通讯协议](/posts/di-1-zhang-dicom-wang-luo-tong-xun-xie-yi)|DICOM 网络通信的“语法”层，涵盖 PDU 通用结构、关联协商（A-ASSOCIATE）、数据传输（P-DATA-TF）、释放与中止（A-RELEASE / A-ABORT），以及 TLV 编码和大端字节序等通用规则。|
|[第 2 章：DICOM Message Service Element](/posts/di-2-zhang-dicom-message-service-element)|DIMSE 消息服务的“通用底座”，涵盖 DIMSE 概念、服务组分类、消息结构、命令集通用字段、请求-响应匹配规则、命令类型速查和通用状态码，是所有 DIMSE 命令（C-STORE、C-FIND、C-ECHO 等）共用的基础。|
|[第 3 章：验证服务（C-ECHO）](/posts/di-3-zhang-yan-zheng-fu-wu)|最基础的 DIMSE 服务，用于验证 DICOM 通信链路是否正常。功能类似于网络中的 `ping` 命令。涵盖请求/响应结构、消息示例、实现要点和常见问题排查。建议在实现存储或 Worklist 服务前优先实现并测试此服务。|
|[第 4 章：存储服务器（C-STORE）](/posts/di-4-zhang-cun-chu-fu-wu-qi)|DICOM 最核心的业务服务，用于接收模态设备发送的 DICOM 图像并存储到本地文件系统。涵盖 C-STORE-RQ/RSP 结构、状态码详解、存储实现指南和常见问题排查。典型场景：CT/MRI/超声等设备向 PACS 发送图像。|
