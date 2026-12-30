import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { width, depth, layouts, pitch } from './layout.js'
import { caseShape, keyShape } from './geometry.js'

export const outerW = width + 15
export const outerD = depth + 15
const finishes = {
  Phosphor: { shell: '#293634', base: '#202827', ink: '#a4bab2', led: '#a2ffb6' },
  Sandstone: { shell: '#b5aa97', base: '#827a6a', ink: '#544738', led: '#ff672b' },
}

function surface(w, d, resolution) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(w * resolution)
  canvas.height = Math.round(d * resolution)
  const ctx = canvas.getContext('2d')
  ctx.scale(canvas.width / w, canvas.height / d)
  ctx.translate(w / 2, d / 2)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  return { ctx, texture }
}

function rectangle(ctx, x, z, w, d, radius, color) {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.roundRect(x - w / 2, z - d / 2, w, d, radius)
  ctx.fill()
}

function floorShadow() {
  const w = outerW + 240,
    d = outerD + 240
  const { ctx, texture } = surface(w, d, 2)
  // Soft studio shadow and a tighter band where the case meets the desk.
  for (const [blur, x, z, alpha] of [
    [75, 12, 17, 0.56],
    [30, 5, 9, 0.8],
    [9, 1, 3, 0.92],
  ]) {
    ctx.filter = `blur(${blur}px)`
    rectangle(ctx, x, z, outerW - 2, outerD - 2, 8, `rgba(0,0,0,${alpha})`)
  }
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(w, d),
    new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false }),
  )
  mesh.rotation.x = -Math.PI / 2
  mesh.position.y = -14
  return mesh
}

function deck(name) {
  const { shell, ink } = finishes[name]
  const { ctx, texture } = surface(outerW, outerD, 8)
  ctx.fillStyle = shell
  ctx.fillRect(-outerW / 2, -outerD / 2, outerW, outerD)

  // Recesses for the switches, including a continuous function row well per group.
  for (const key of layouts[name]) {
    const { x, z, w, d } = key
    ctx.shadowColor = '#000a'
    ctx.shadowBlur = 18
    rectangle(ctx, x, z, w + 1.1, d + 1.1, 1.6, '#090d0d')
  }
  ctx.shadowBlur = 0

  const x = width / 2 - 2 * pitch,
    z = (pitch - depth) / 2
  ctx.fillStyle = ink
  ctx.font = 'bold 4.2px monospace'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('VIM  /  CZ', x - 18, z + 0.2)
  for (let i = 0; i < 3; i++) rectangle(ctx, x + 7 + 11 * i, z, 5.2, 1.9, 0.95, '#121613')
  return texture
}

async function printKey({ src, w, d, color }) {
  const img = new Image()
  img.src = src
  await img.decode()
  const { ctx, texture } = surface(w, d, 10)
  ctx.fillStyle = color
  ctx.fillRect(-w / 2, -d / 2, w, d)
  ctx.drawImage(img, -w / 2, -d / 2, w, d)
  return texture
}

export function buildModel(scene) {
  const keys = new Map()
  scene.add(floorShadow())
  const shell = new THREE.MeshPhongMaterial({ vertexColors: true, specular: 0x393e3e, shininess: 44 })
  const base = shell.clone()
  for (const [material, y, h, gap, bevel] of [
    [base, -14, 5.6, 1, 1.6],
    [new THREE.MeshBasicMaterial({ color: 0x090d0e }), -8.4, 0.55, 1.5, 0.15],
    [shell, -7.85, 7.85, 0, 1.5],
  ]) {
    const mesh = new THREE.Mesh(caseShape(outerW - gap, outerD - gap, h, 6, bevel), material)
    mesh.position.y = y
    scene.add(mesh)
  }

  const leds = ['NumLock', 'CapsLock', 'ScrollLock'].map((code, index) => {
    const light = new THREE.Mesh(
      new RoundedBoxGeometry(4, 0.55, 1.18, 3, 0.26),
      new THREE.MeshBasicMaterial(),
    )
    light.position.set(width / 2 - 2 * pitch + 7 + 11 * index, 0.15, (pitch - depth) / 2)
    light.userData = { code, on: index === 0 }
    scene.add(light)
    return light
  })
  for (const key of layouts.Phosphor) {
    const material = new THREE.MeshPhongMaterial({ vertexColors: true, specular: 0x333637, shininess: 23 })
    const mesh = new THREE.Mesh(keyShape(key), material)
    mesh.position.set(key.x, 0, key.z)
    mesh.userData = { code: key.code, until: 0, held: false }
    if (key.code === 'KeyF' || key.code === 'KeyJ') {
      const ridge = new THREE.Mesh(
        new RoundedBoxGeometry(3.6, 0.42, 0.62, 3, 0.2),
        new THREE.MeshPhongMaterial(),
      )
      ridge.position.set(0, 8.86, 5.55)
      mesh.add(ridge)
      mesh.userData.ridge = ridge
    }
    keys.set(key.code, mesh)
    scene.add(mesh)
  }

  const textures = new Map()
  let current
  function updateLights() {
    for (const led of leds) {
      led.material.color.set(led.userData.on ? finishes[current].led : '#39413d')
    }
  }

  async function setFinish(name) {
    current = name
    if (!textures.has(name)) {
      textures.set(name, Promise.all([deck(name), ...layouts[name].map(printKey)]))
    }
    const [plate, ...prints] = await textures.get(name)
    if (name !== current) return false
    shell.map = plate
    base.color.set(finishes[name].base)
    layouts[name].forEach((key, index) => {
      const mesh = keys.get(key.code)
      mesh.material.map = prints[index]
      if (mesh.userData.ridge) mesh.userData.ridge.material.color.set(key.color)
      mesh.userData.key = key
    })
    updateLights()
    return true
  }

  function toggleLock(code) {
    const led = leds.find((item) => item.userData.code === code)
    if (led) {
      led.userData.on = !led.userData.on
      updateLights()
    }
  }

  return { keys, setFinish, toggleLock }
}
