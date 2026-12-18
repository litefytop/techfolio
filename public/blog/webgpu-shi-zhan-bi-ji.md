---
title: "WebGPU 实战笔记"
slug: "webgpu-shi-zhan-bi-ji"
date: 2026-06-25
updated: 2026-06-28
category: "开发日志"
section: "开发日志"
source: "https://zcnbjk09hu9v.feishu.cn/wiki/BvC7wgjDgigThbkXYCWc2qjOnCh"
source_token: "A0uQdwsyKoVubkxdhFVc1pPinld"
order: 0
description: ""
---
<title>WebGPU 实战笔记</title>

# 术语与统一约定

## 一、数学基础

| 术语 | 英文 | 说明 |
|-|-|-|
| 齐次坐标 | Homogeneous Coordinates | vec4(x,y,z,w)，xyz 为顶点三维坐标；w=1 表位置，w=0 表方向 |
| 列主序 | Column-Major | 矩阵按列存储，数组下标 = 列号 × 4 + 行号，WebGPU / WGSL 强制使用 |
| 单位矩阵 | Identity Matrix | 对角线为 1、其余为 0 的 4×4 矩阵，矩阵乘法的基础基底 |
| 平移矩阵 | Translation Matrix | 实现物体空间位置偏移的 4×4 齐次变换矩阵 |
| 旋转矩阵 | Rotation Matrix | 绕坐标轴旋转顶点的正交矩阵，行列式为 1 |
| 缩放矩阵 | Scale Matrix | 对坐标轴进行拉伸/压缩的变换矩阵 |
| 反射/镜像矩阵 | Reflection Matrix | 实现图形沿轴/平面翻转，正交矩阵，行列式为 -1 |
| 剪切矩阵 | Shear Matrix | 实现图形倾斜形变，无缩放、旋转属性 |
| 复合变换 | Composite Transform | 多个变换矩阵连续相乘，执行顺序从右向左 |

## 二、相机与投影图形学

| 术语 | 英文 | 说明 |
|-|-|-|
| 视点/相机位置 | Eye | 观察者在世界空间的三维坐标，LookAt 算法核心点位，区别于世界原点(0,0,0) |
| 观察目标点 | LookAt / Target | 相机视线对准的三维坐标点，与 eye 共同决定相机朝向 |
| 上方向向量 | Up Vector | 定义相机自身竖直朝向，常规取值 vec3(0,1,0) |
| 视图矩阵 | View Matrix | 将世界坐标变换至相机空间，由 eye、target、up 向量计算得出 |
| 相机空间/观察空间 | View Space | 以 eye 为原点的局部三维坐标系，顶点先经 View 矩阵转入该空间再做投影 |
| 相机距离 | Camera Distance | eye 坐标与 target 坐标的向量长度 length(eye-target)，用于缩放、距离判断 |
| 模型矩阵 | Model Matrix | 控制单个图形自身平移、旋转、缩放、镜像变换 |
| MVP 矩阵 | MVP Matrix | 模型×视图×投影复合矩阵，完整顶点变换链路 `Proj * View * Model` |
| 投影矩阵 | Projection Matrix | 将顶点从相机空间变换到裁剪空间 |
| 裁剪空间 | Clip Space | 经过投影矩阵变换后的四维坐标 (x,y,z,w)，GPU 在此阶段裁剪视锥体外顶点 |
| NDC | Normalized Device Coordinates | 透视除法后的标准化坐标，WebGPU 范围：x,y∈[-1,1]，z∈[0,1] |
| 透视除法 | Perspective Division | GPU 自动执行 ndc = clip.xyz / clip.w，产生近大远小效果 |
| 视锥体 | Frustum | 透视投影的可视范围（四棱台），由 FOV、宽高比、近远平面共同定义 |
| FOV | Field of View | 垂直视场角（弧度），控制透视“广角”程度，f = 1/tan(fovY/2) |
| 宽高比 | Aspect Ratio | 画布宽度/高度，修正 X 轴缩放，防止画面拉伸 |
| 近裁剪面 / 远裁剪面 | Near / Far Plane | 控制可视深度范围，near > 0，far > near；z=-near 映射 NDC 深度 0，z=-far 映射 NDC 深度 1 |

## 三、着色器与语言

| 术语 | 英文 | 说明 |
|-|-|-|
| WGSL | WebGPU Shading Language | WebGPU 专属着色器语言 |
| 着色器模块 | Shader Module | WGSL 源码编译后的二进制产物，连接 WGSL 代码与管线 |
| 顶点着色器 | Vertex Shader | 逐顶点执行，负责坐标矩阵变换，输出裁剪空间坐标及插值变量 |
| 片元着色器 | Fragment Shader | 逐像素执行，接收插值数据，输出最终颜色 |
| 计算着色器 | Compute Shader | 计算管线专用，通用并行计算，不参与图形光栅化渲染 |
| 入口点 | Entry Point | 着色器标记 @vertex、@fragment、@compute 的函数，管线指定入口执行 |
| 绑定组 | Bind Group | 缓冲区、纹理、采样器打包集合，通过 @group / @binding 映射至着色器 |
| Uniform 缓冲区 | Uniform Buffer | CPU 上传至 GPU 的只读全局参数（变换矩阵、全局配色），单次绘制全程复用 |
| 存储缓冲区 | Storage Buffer | GPU 可读可写缓冲区，存放大批量顶点、粒子、业务数据 |
| 插值变量 | Varying Variable | 顶点着色器输出、片元着色器读取，光栅化自动平滑插值 |

## 四、渲染管线

| 术语 | 英文 | 说明 |
|-|-|-|
| 渲染管线 | Render Pipeline | 图形完整链路：顶点输入→顶点着色器→图元装配→光栅化→片元着色器→深度测试→输出 |
| 计算管线 | Compute Pipeline | 通用计算执行环境，仅运行计算着色器 |
| 管线布局 | Pipeline Layout | 声明管线全部绑定组布局，创建管线时固定绑定规则 |
| 绑定组布局 | Bind Group Layout | 单个绑定组的数据结构描述，组合进管线布局 |
| 顶点缓冲区 | Vertex Buffer | 存放顶点位置、颜色、法线等几何数据，驻留 GPU 显存 |
| 索引缓冲区 | Index Buffer | 顶点索引数组，复用顶点组装三角形，减少显存占用 |
| 图元拓扑 | Primitive Topology | 顶点组装图形规则，常用 triangle-list、triangle-strip、line-list |
| 光栅化 | Rasterization | 矢量三角形转换为像素片元网格的过程 |
| DrawCall | 绘制调用 | 一次绑定资源、执行 draw 的绘制指令，批量渲染核心性能指标 |

## 五、GPU 资源管理

| 术语 | 英文 | 说明 |
|-|-|-|
| 适配器 | Adapter | 物理 GPU 抽象，通过 navigator.gpu.requestAdapter() 获取 |
| 设备 | Device | GPU 逻辑连接，所有 WebGPU 资源由 device.create\*() 创建 |
| 队列 | Queue | 命令缓冲区提交通道，device.queue 负责数据上传与指令提交 |
| 命令编码器 | Command Encoder | 录制渲染、拷贝、计算 GPU 指令 |
| 命令缓冲区 | Command Buffer | 编码完成的指令集合，提交队列由 GPU 执行 |
| 缓冲区映射 | Buffer Map | mapAsync 显存读写映射，用于超大数据 GPU-CPU 互传 |
| 缓冲区写入 | writeBuffer | CPU TypedArray 直接拷贝数据至 GPUBuffer，常规渲染首选方案 |

## 六、纹理与采样

| 术语 | 英文 | 说明 |
|-|-|-|
| 纹理 | Texture | 2D/3D 图像 GPU 资源，device.createTexture() 创建 |
| 纹理视图 | Texture View | 纹理指定格式、层级视图，绑定着色器使用 |
| 采样器 | Sampler | 控制纹理采样规则：过滤（最近邻/线性）、寻址（重复/夹紧/镜像） |
| 纹素 | Texel | 纹理最小像素单元，区别于屏幕 Pixel |

## 七、帧缓冲与输出

| 术语 | 英文 | 说明 |
|-|-|-|
| 渲染通道 | Render Pass | 一组连续渲染指令，绑定颜色、深度附着执行绘制 |
| 颜色附着 | Color Attachment | 渲染输出画布纹理/离屏纹理，存储画面像素颜色 |
| 深度附着 | Depth Attachment | 深度缓冲输出载体，存储片元深度值 |
| 深度缓冲 | Depth Buffer | 存储 NDC 深度，用于遮挡剔除 |
| 深度测试 | Depth Test | 对比新旧片元深度，决定是否覆盖像素 |
| 视口 | Viewport | NDC 标准化坐标映射到画布像素区域，setViewport() 配置 |
| 清除颜色 / 清除深度 | Clear Color / Depth | 渲染通道启动前重置附着底色与深度值 |

# 📦 相关仓库

- 学习笔记（Demo）：[地址] —— 跟着文档分步实践，每章节配套示例代码
- 开源 UI 图表库：[地址] —— 工程化封装后的 Chart 完整源码
