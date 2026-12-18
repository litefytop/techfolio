---
title: "第七章：Three.js 渲染"
slug: "di-qi-zhang-three-js-xuan-ran"
date: 2026-07-14
updated: 2026-07-16
category: "开发日志"
section: "点云开发手册"
source: "https://zcnbjk09hu9v.feishu.cn/wiki/BZ90w3cDqi14BnkzOIAcBBYLnEc"
source_token: "JorKdX5GuoPSvXxnmvSccFWtnId"
order: 0
description: "将处理后的点云数据在浏览器中渲染为 3D 场景，支持鼠标拖拽旋转查看。"
---
## 本章目标

将处理后的点云数据在浏览器中渲染为 3D 场景，支持鼠标拖拽旋转查看。

## 整体流程

```
WASM 返回 Float32Array [x, y, z, x, y, z, ...]
        ↓
BufferGeometry 构建
        ↓
Points 对象添加到场景
        ↓
OrbitControls 交互控制
        ↓
屏幕显示 3D 点云
```

## 步骤 1：引入 Three.js

在 `web/main.js` 中，从 `three` 和 `three/addons/` 导入所需模块。工程化项目使用 ES Module 方式引入：

```javascript
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
```

## 步骤 2：场景初始化

```javascript
// 场景
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x1a1a2e);

// 相机
const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.set(5, 3, 8);

// 渲染器
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
document.getElementById('container').appendChild(renderer.domElement);

// 轨道控制器
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.1;
controls.target.set(0, 0, 0);
controls.update();
```

## 步骤 3：渲染点云

```javascript
let pointsMesh = null;

function renderPoints(positions, count) {
    // 清理旧点云
    if (pointsMesh) {
        scene.remove(pointsMesh);
        pointsMesh.geometry.dispose();
        pointsMesh.material.dispose();
    }

    // 构建几何体
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    // 点材质
    const material = new THREE.PointsMaterial({
        size: 0.03,
        color: 0x4fc3f7,
        opacity: 0.8,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        sizeAttenuation: true,
    });

    pointsMesh = new THREE.Points(geometry, material);
    scene.add(pointsMesh);

    // 自动适配相机
    autoFitCamera(geometry);
}
```

## 步骤 4：自动适配相机

```javascript
function autoFitCamera(geometry) {
    geometry.computeBoundingBox();
    const bbox = geometry.boundingBox;
    if (!bbox) return;

    const center = new THREE.Vector3();
    bbox.getCenter(center);

    const size = bbox.max.distanceTo(bbox.min);
    const distance = size * 1.2;

    camera.position.set(
        center.x + distance * 0.6,
        center.y + distance * 0.5,
        center.z + distance * 0.8
    );
    controls.target.copy(center);
    controls.update();
}
```

## 步骤 5：按高度配色

```javascript
function renderPointsWithColor(positions, count) {
    // 计算高度范围
    let minY = Infinity, maxY = -Infinity;
    for (let i = 1; i < positions.length; i += 3) {
        const y = positions[i];
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
    }
    const range = maxY - minY || 1;

    // 为每个点生成颜色
    const colors = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
        const t = (positions[i * 3 + 1] - minY) / range;
        // 蓝 → 青 → 黄 → 红 渐变
        colors[i * 3] = t;
        colors[i * 3 + 1] = 0.3 + 0.7 * (1 - t);
        colors[i * 3 + 2] = 1 - t;
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const material = new THREE.PointsMaterial({
        size: 0.03,
        vertexColors: true,
        opacity: 0.9,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        sizeAttenuation: true,
    });

    pointsMesh = new THREE.Points(geometry, material);
    scene.add(pointsMesh);
    autoFitCamera(geometry);
}
```

## 步骤 6：窗口自适应

```javascript
window.addEventListener('resize', () => {
    const width = window.innerWidth;
    const height = window.innerHeight;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);
});
```

## 步骤 7：动画循环

```javascript
function animate() {
    requestAnimationFrame(animate);
    controls.update();
    renderer.render(scene, camera);
}
animate();
```

## 完整调用流程

```javascript
import init, { process_pcd } from './pkg/pcd_viewer.js';

async function main() {
    await init();

    const file = document.getElementById('fileInput').files[0];
    const buffer = await file.arrayBuffer();
    const data = new Uint8Array(buffer);

    const voxelSize = 0.05;
    const result = process_pcd(data, voxelSize);

    renderPointsWithColor(result, result.length / 3);
}
```

## 点大小调整参考

| 场景 | 推荐大小 |
|-|-|
| 稀疏点云（< 1 万点） | 0.1 - 0.2 |
| 中等密度（1-10 万点） | 0.03 - 0.05 |
| 高密度（> 10 万点） | 0.01 - 0.02 |

## 验证标准

- [ ] 点云能正确显示在场景中

- [ ] 鼠标拖拽可旋转、平移、缩放

- [ ] 相机自动适配到合适的观看距离

- [ ] 高度配色能正常显示

- [ ] 窗口缩放时画面自适应

- [ ] 帧率保持 50 FPS 以上
