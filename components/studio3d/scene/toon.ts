// 卡通着色共享资源：三阶色阶贴图（所有 meshToonMaterial 共用），明快的手绘感。
import * as THREE from 'three'

let gradient: THREE.DataTexture | null = null

export function getToonGradient(): THREE.DataTexture {
  if (!gradient) {
    const data = new Uint8Array([130, 200, 255]) // 暗 / 中 / 亮 三阶
    gradient = new THREE.DataTexture(data, 3, 1, THREE.RedFormat)
    gradient.minFilter = THREE.NearestFilter
    gradient.magFilter = THREE.NearestFilter
    gradient.needsUpdate = true
  }
  return gradient
}
