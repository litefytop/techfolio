---
title: "点云开发手册"
slug: "dian-yun-kai-fa-shou-ce"
date: 2026-07-12
updated: 2026-07-17
category: "开发日志"
section: "开发日志"
source: "https://zcnbjk09hu9v.feishu.cn/wiki/AAmEw7vlpiqL0Ek4ZDkce4ghnJe"
source_token: "M6nid9PUTojK5hxGp8VcGY7lnoh"
order: 0
description: ""
---
|章节|说明|
|---|---|
|[第一章：PCD 文件结构](/posts/di-yi-zhang-pcd-wen-jian-jie-gou)|PCD 文件结构、Header 字段、数据类型、COUNT 含义|
|[第二章：实现 PCD 解析器](/posts/di-er-zhang-shi-xian-pcd-jie-xi-qi)|解析流程、定位 DATA 行、计算偏移量、读取 Body|
|[第三章：WASM 集成](/posts/di-san-zhang-wasm-ji-cheng)|Rust 编译为 WASM、`wasm-bindgen` 用法、JS 调用|
|[第四章：体素滤波](/posts/di-si-zhang-ti-su-lv-bo)|算法原理、网格坐标计算、重心合并|
|[第五章：零拷贝优化](/posts/di-wu-zhang-ling-kao-bei-you-hua)|裸指针、`memory.buffer`、所有权管理|
|[第六章：Web Worker 异步处理](/posts/di-liu-zhang-web-worker-yi-bu-chu-li)|Worker 加载 WASM、主从通信、Transferable|
|[第七章：Three.js 渲染](/posts/di-qi-zhang-three-js-xuan-ran)|BufferGeometry、点云材质、高度配色|
|[第八章：STL 格式扩展](/posts/di-ba-zhang-stl-ge-shi-kuo-zhan)|STL 文件结构、ASCII/二进制解析、网格渲染|

- **PCD 格式解析**：从结构到二进制读取的完整实现
- **体素滤波降采样**：百万点云实时优化
- **WASM 集成**：Rust 编译为 WASM，在浏览器中高性能运行
- **零拷贝数据传输**：消除 WASM 与 JS 之间的内存拷贝
- **Web Worker 异步处理**：不阻塞 UI 的后台计算
- **Three.js 渲染**：3D 点云可视化
