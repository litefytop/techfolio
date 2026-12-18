---
title: "第五章 绑定组体系与逐帧渲染完整流程"
slug: "di-wu-zhang-bang-ding-zu-ti-xi-yu-zhu-zhen-xuan-ran-wan-zheng-liu-cheng"
date: 2026-06-25
updated: 2026-06-27
category: "开发日志"
section: "WebGPU 实战笔记"
source: "https://zcnbjk09hu9v.feishu.cn/wiki/PiQKwzo5VixvbEkM4vvcswaVnQf"
source_token: "DQFFd2gCYotPnnxtXpMc12FUnHf"
order: 0
description: "一次性创建高开销GPU资源，不放进渲染循环，组件销毁统一销毁释放"
---
## 一、两大执行阶段（核心区分）

### 1. 初始化阶段

一次性创建高开销GPU资源，不放进渲染循环，组件销毁统一销毁释放

1. 顶点缓冲区

- 存储坐标、颜色等顶点数据

```typescript
// CPU顶点数据
const vertices = new Float32Array([x,y,r,g,b, ...]);
// 创建GPU顶点缓冲区
const vertexBuffer = device.createBuffer({size: vertices.byteLength, usage: VERTEX | COPY_DST});
device.queue.writeBuffer(vertexBuffer, 0, vertices);
```

1. 全局变量缓冲区

- 强制规则：内存16字节对齐，不足补占位浮点数

```typescript
 const uniformBuffer = device.createBuffer({
          size: MULTIPLES_OF_SIXTEEN, // 16的倍数
          usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
        });// 创建Uniform 缓冲区
```

1. 组

1）bindGroupLayout（模板）

定义规范：binding编号、资源类型、可见着色器阶段

只做格式校验，可批量生成多个bindGroup，自身不持有资源

2）bindGroup（资源包）

依赖Layout创建，填入真实Buffer/纹理；一个bindGroup只能对应一个Layout

binding是组内最小单元，一一对应WGSL `@group(N) @binding(X)`

3）PipelineLayout

管线参数，把多个Layout打包，数组下标对应着色器 `@group(0)/@group(1)`，传入管线

> Layout 是创建 Group 的模板，Group 是 binding 的父容器。
> 
> Layout 是`bindGroupLayout`简称，Group 是`bindGroup`简称；

```typescript
        const bindGroupLayout = device.createBindGroupLayout({
          entries: [
            {
              binding: 0,
              visibility: GPUShaderStage.VERTEX,
              buffer: { type: 'uniform' },
            },
          ],
        });// 创建模板

        const bindGroup = device.createBindGroup({
          layout: bindGroupLayout,
          entries: [{ binding: 0, resource: { buffer: uniformBuffer } }],
        });// 创建组
      
        const pipeline = device.createRenderPipeline({
          layout: device.createPipelineLayout({ bindGroupLayouts: [bindGroupLayout] }),
          //传入模板数据
          ...
        });// 创建管线
```

1. 渲染管线 

- layout：模板
- vertex：顶点
- fragment：片元着色器
- primitive：原型属性
- 3D额外配置depthStencil：深度纹理格式、深度写入、深度比较规则

1. 3D独有：深度纹理depthTexture

用于遮挡判定，2D项目不用创建

### 2. 逐帧渲染阶段（requestAnimationFrame，60次/秒）

只更新数据、录制绘制指令，不新建任何GPU长期资源

临时对象：命令编码器、渲染通道、纹理视图，帧结束自动回收

1. 计算动态数据（旋转、相机、MVP投影矩阵），写入Uniform缓冲
2. 获取画布输出纹理，生成view视图
3. 创建CommandEncoder命令编码器，录制GPU操作
4. 开启RenderPass渲染通道

   - colorAttachments：画布清屏颜色、清空/保存规则
   - 3D额外添加depthStencilAttachment深度附件
5. 通道内固定绑定顺序

setPipeline → setBindGroup → setVertexBuffer →（有索引则setIndexBuffer）

1. 执行绘制 draw / drawIndexed
2. 关闭通道，编码器提交指令给GPU队列
3. 请求下一帧渲染

## 二、核心层级关系（极简）

1. bindGroupLayout（模板）→ bindGroup（资源包）→ binding（包内编号）
2. PipelineLayout = Layout数组，数组序号对应着色器group号
3. 渲染挂载：setBindGroup(编号, bindGroup) 和Layout无绑定关系

## 三、必记注意事项

1. 性能红线：缓冲、管线、Layout、bindGroup只初始化一次，禁止在帧循环创建
2. 显存泄漏：手动创建的GPUBuffer必须调用destroy()释放
3. Uniform硬性规则：整体大小16字节对齐
4. 编号隔离：binding编号只在当前bindGroup生效，不同group同号不冲突
5. NDC特性：模型坐标固定，画布缩放由硬件自动映射，无需手动改顶点
6. 3D必备：深度纹理 + 管线depthStencil配置 + renderPass深度附件三者缺一不可，否则穿模
7. 顶点匹配：pipeline.buffers里shaderLocation、offset、format必须和WGSL @location完全对应，画面会错乱
8. 矩阵顺序：MVP运算顺序 P \* V \* M，顺序颠倒图形变形
