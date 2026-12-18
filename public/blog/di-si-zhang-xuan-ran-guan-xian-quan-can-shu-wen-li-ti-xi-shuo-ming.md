---
title: "第四章 渲染管线全参数 & 纹理体系说明"
slug: "di-si-zhang-xuan-ran-guan-xian-quan-can-shu-wen-li-ti-xi-shuo-ming"
date: 2026-06-26
updated: 2026-06-27
category: "开发日志"
section: "WebGPU 实战笔记"
source: "https://zcnbjk09hu9v.feishu.cn/wiki/Gtqxw4W3hiK4tukS33Bclebhn3d"
source_token: "ScadddgqXo2hAWxyCdMcrxTfnwd"
order: 0
description: "1. layout（必填）"
---
<title>第四章 渲染管线全参数 &amp; 纹理体系说明</title>

# 一、渲染管线（createRenderPipeline 完整参数详解）

## 字段区分：必填 / 可选

1. layout（必填）

支持两种赋值形式：手动创建 `GPUPipelineLayout` / `"auto"` 自动布局

- `GPUPipelineLayout`：容纳多组 `bindGroupLayout`，数组下标对应着色器 `@group(N)`，统一约束着色器可访问的全部GPU资源，支持多管线复用同一套绑定组；
- `"auto"`：由WebGPU根据着色器代码自动推导资源布局，局限性：该管线无法与其他管线共用 `bindGroup`。

1. vertex（必填，GPUVertexState）

控制顶点着色器与顶点数据解析规则

- module：编译后的WGSL着色器模块；
- entryPoint：顶点着色器入口函数，标准命名 `vs_main`；
- buffers：顶点缓冲配置数组shaderLocation：对应WGSL `@location()`；offset：当前属性在单个顶点内的起始字节偏移；format：数据向量格式，例 `float32x2` / `float32x3`。

  - arrayStride：单个顶点占用总字节；
  - attributes：顶点属性映射规则

1. fragment（可选，GPUFragmentState）

片元着色器与颜色输出配置，省略则进入无颜色输出模式（仅渲染深度）

- module、entryPoint：片元着色器模块与入口函数，标准命名 `fs_main`；
- targets[]：多路输出纹理配置项

format：输出纹理色彩格式；

blend：颜色混合规则，用于半透明、透明贴图，本Demo未使用。

1. primitive（可选，GPUPrimitiveState）

图元绘制基础规则

- topology：图元类型 `triangle-list` / `line-list` / `point-list`；
- cullMode：背面剔除策略 `none` / `front` / `back`，3D模型常用；

扩展配套：frontFace（三角正面缠绕判定）、stripIndexFormat（条带拓扑专用）。

1. depthStencil（可选，GPUDepthStencilState）

深度+模板缓冲配置，纯2D场景无需配置，3D遮挡逻辑必备

包含深度对比函数、深度写入开关、模板读写操作；使用时必须搭配对应格式的深度纹理。

1. multisample（可选，GPUMultisampleState）

MSAA多重采样抗锯齿配置，控制采样份数、Alpha覆盖等抗锯齿相关逻辑。

1. label（可选）

管线调试标识字符串，仅用于日志区分管线，不参与渲染计算。

# 二、纹理完整体系

贴图渲染三对象：`GPUTexture` + `GPUTextureView` + `GPUSampler`，贴图采样场景三者必须搭配使用；基础2D纯色渲染可通过 `getCurrentTexture` 获取画布输出纹理，无需手动创建自定义纹理。

## 2.1 GPUTexture 纹理存储容器

承载像素数据，可作为渲染输出附件（颜色/深度缓冲），也可作为贴图资源供着色器采样。

创建配置 `GPUTextureDescriptor` 核心参数：

1. size：纹理三维尺寸 `{width, height, depthOrArrayLayers}`
2. mipLevelCount：Mipmap层级，默认1；开启后远距离采样更平滑，减少锯齿
3. sampleCount：多重采样数，1为普通纹理，大于1为MSAA抗锯齿纹理
4. dimension：纹理维度 `1d` / `2d` / `3d`，常规贴图默认 `2d`
5. format：像素存储格式

- 颜色类：`rgba8unorm`、`rgba8unorm-srgb`（自带sRGB伽马校正）
- 深度类：`depth24plus`、`depth32float`，配合管线 depthStencil 使用

1. usage：用途位标识（支持多值按位组合）

- TEXTURE_BINDING：作为贴图在着色器内采样
- RENDER_ATTACHMENT：作为渲染通道输出附件
- COPY_SRC / COPY_DST：支持像素数据上传、拷贝导出

1. viewFormats：扩展兼容视图格式，多用于普通色彩与sRGB互相切换，存在性能损耗，无需求不配置

### 创建GPUTexture完整示例代码

```typescript
const textureDesc: GPUTextureDescriptor = {
  size: { width: 512, height: 512, depthOrArrayLayers: 1 },
  mipLevelCount: 1,
  sampleCount: 1,
  dimension: "2d",
  format: "rgba8unorm",
  usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST,
};
const texture = device.createTexture(textureDesc);
```

## 2.2 GPUTextureView 纹理视图

1. 创建方式：由已有 `GPUTexture` 调用 `.createView()` 生成，可传入自定义 `GPUTextureViewDescriptor` 限定读取范围，不传参数则使用默认全量视图。
2. 核心作用：GPUTexture 底层存储像素，但不允许直接绑定到渲染通道、绑定组；视图是纹理对外操作的标准化入口，隔离纹理原始存储与上层渲染逻辑。
3. 可自定义限制范围：指定读取的Mip层级区间、纹理数组切片、覆盖兼容视图格式。
4. 使用场景：渲染通道 colorAttachments / depthStencilAttachment、bindGroup 内贴图资源。

### 创建TextureView完整示例代码

```typescript
// 默认全量视图
const defaultView = texture.createView();

// 自定义限定切片视图
const sliceView = texture.createView({
  baseMipLevel: 0,
  mipLevelCount: 1,
  baseArrayLayer: 0,
  arrayLayerCount: 1,
});

// 画布每帧获取输出纹理，直接生成视图（基础2D渲染方案）
const canvasTexture = context.getCurrentTexture();
const canvasView = canvasTexture.createView();
```

## 2.3 GPUSampler 纹理采样器

1. 创建方式：通过 `device.createSampler({...})` 新建，不属于纹理附属对象，是独立GPU资源。
2. 核心作用：定义着色器读取贴图时的采样规则，不存储图像像素，只存储采样算法配置。
3. 必须搭配使用：单独纹理/视图无法控制拉伸、UV边界效果，采样器与纹理视图成对放入 bindGroup，传入片元着色器读取贴图。
4. 核心可配置项：

- 过滤模式：mag/min/mipmap，可选 linear（线性平滑）/ nearest（就近像素）；
- 环绕模式：addressModeU/V/W，repeat 重复、mirrored-repeat 镜像重复、clamp-to-edge 边缘拉伸；
- 比较函数：深度贴图专用对比采样逻辑。

### 创建GPUSampler完整示例代码

```typescript
const sampler = device.createSampler({
  magFilter: "linear",
  minFilter: "linear",
  mipmapFilter: "linear",
  addressModeU: "repeat",
  addressModeV: "repeat",
  addressModeW: "repeat",
});
```

## 2.4 贴图资源绑定完整流程代码

```typescript
// 1. 布局声明贴图+采样器
const textureBindGroupLayout = device.createBindGroupLayout({
  entries: [
    {
      binding: 0,
      visibility: GPUShaderStage.FRAGMENT,
      texture: {},
    },
    {
      binding: 1,
      visibility: GPUShaderStage.FRAGMENT,
      sampler: {},
    },
  ],
});

// 2. 打包纹理视图+采样器进绑定组
const textureBindGroup = device.createBindGroup({
  layout: textureBindGroupLayout,
  entries: [
    { binding: 0, resource: textureView },
    { binding: 1, resource: sampler },
  ],
});

// 3. 渲染通道内绑定使用
const pass = commandEncoder.beginRenderPass({/* ... */});
pass.setBindGroup(0, textureBindGroup);
```

# 三、配套关联说明

1. 基础2D纯色渲染无需手动创建GPUTexture、GPUSampler，每帧调用 `context.getCurrentTexture()` 获取画布输出纹理，直接创建视图绑定渲染通道即可；贴图采样、3D场景必须完整使用 `GPUTexture+GPUTextureView+GPUSampler` 三者组合；
2. 3D贴图、半透明混合、离屏渲染、MSAA抗锯齿、物体深度遮挡场景，会完整用到上述全部管线参数与整套纹理体系；
3. 3D管线开启 depthStencil 时，必须配套创建同格式深度GPUTexture，否则深度遮挡功能失效；
4. 完整贴图使用链路：`device.createTexture()` 创建纹理 → `.createView()` 生成视图 → `device.createSampler()` 创建采样器 → 视图+采样器打包进 bindGroup 供着色器采样。
