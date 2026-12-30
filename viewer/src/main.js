import * as THREE from 'three'
import { buildModel, outerW, outerD } from './model.js'

const $ = (selector) => document.querySelector(selector)
const canvas = $('canvas')
const guide = $('dialog')
const loupe = $('#loupe')
const clamp = THREE.MathUtils.clamp
const scene = new THREE.Scene()
const camera = new THREE.PerspectiveCamera(32, 1, 10, 1600)
const context = canvas.getContext('webgl2', { antialias: true, alpha: true })
if (!context) {
  $('#status').textContent =
    'This 3D preview needs WebGL 2. Try enabling hardware acceleration in your browser.'
  throw new Error('WebGL 2 unavailable')
}
const renderer = new THREE.WebGLRenderer({ canvas, context, antialias: true, alpha: true })
canvas.addEventListener('webglcontextrestored', () => renderSoon())
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))

scene.add(new THREE.HemisphereLight(0xf4fcff, 0x888d99, 1.15))
function light(color, strength, x, y, z) {
  const source = new THREE.DirectionalLight(color, strength)
  source.position.set(x, y, z)
  scene.add(source)
}
light(0xfffaf0, 1.86, -3, 5, -2)
light(0xe4f6ff, 0.72, 4, 3, 1)
light(0xc9f0ff, 1.7, 1, 0.6, -4)

const { keys, toggleLock, setFinish } = buildModel(scene)
const caps = [...keys.values()]
const pressed = new Set()
let hovered,
  hoverTimer,
  ready = false
let frame = 0,
  last = 0
const home = { yaw: -0.38, tilt: 0.65, zoom: 1, x: 0, y: 0 }
const target = { ...home }
const view = { ...home }

const distance = 850
let room, middle, centerX, centerY
let mode = 'angle'

function initialPose() {
  return mode === 'top' ? { ...home, yaw: 0, tilt: 0.0001 } : home
}

// Project all eight corners to keep even a diagonal board in the viewport
// at 100%. The user's zoom and pan apply on top of that framing.
function fitCamera(w) {
  const bounds = new THREE.Box2()
  for (const x of [-outerW / 2, outerW / 2]) {
    for (const z of [-outerD / 2, outerD / 2]) {
      for (const y of [-14, 9]) {
        const p = camera.worldToLocal(new THREE.Vector3(x, y, z))
        bounds.expandByPoint(new THREE.Vector2(p.x, -p.y).multiplyScalar(-distance / p.z))
      }
    }
  }
  const size = bounds.getSize(new THREE.Vector2())
  const center = bounds.getCenter(new THREE.Vector2())
  const scale = Math.min(
    (w * (w < 700 ? 0.91 : 0.84)) / size.x,
    (room * 0.85) / size.y,
    Math.max(w, room) / 370,
  )
  centerX = w / 2 - center.x * scale
  centerY = middle - center.y * scale
  return scale
}

function resize() {
  const w = canvas.clientWidth,
    h = canvas.clientHeight
  renderer.setSize(w, h, false)
  const areaTop = $('header').getBoundingClientRect().bottom
  const areaBottom = $('footer').getBoundingClientRect().top
  room = Math.max(100, areaBottom - areaTop)
  middle = (areaTop + areaBottom) / 2
  const aspect = w / room
  home.yaw = -clamp(0.65 / aspect - 0.01, 0.14, 1.24)
  home.tilt = clamp(0.45 + aspect * 0.1, 0.49, 0.72)
  const pose = initialPose()
  if (mode) {
    view.yaw = target.yaw = pose.yaw
    view.tilt = target.tilt = pose.tilt
  }
  renderSoon()
}

function renderSoon() {
  if (ready && !frame) frame = requestAnimationFrame(render)
}

function render(time) {
  frame = 0
  const dt = clamp(time - last, 1, 50)
  last = time
  for (const prop in target) {
    if (Math.abs(view[prop] - target[prop]) < 0.0001) view[prop] = target[prop]
    else {
      view[prop] = THREE.MathUtils.damp(view[prop], target[prop], 16, dt / 1000)
      renderSoon()
    }
  }
  const { yaw, tilt, zoom, x, y } = view
  const w = canvas.clientWidth,
    h = canvas.clientHeight
  camera.position.setFromSphericalCoords(distance, tilt, yaw)
  camera.lookAt(0, 0, 0)
  const scale = fitCamera(w)
  camera.fov = 2 * THREE.MathUtils.radToDeg(Math.atan(h / (2 * scale * distance * zoom)))
  camera.setViewOffset(w, h, w / 2 - centerX - x, h / 2 - centerY - y, w, h)

  for (const mesh of caps) {
    const data = mesh.userData
    const down = data.held || pressed.has(data.code) || time < data.until
    const end = down ? -3.6 : 0
    if (mesh.position.y !== end) {
      mesh.position.y = THREE.MathUtils.damp(mesh.position.y, end, down ? 45 : 24, dt / 1000)
      if (Math.abs(mesh.position.y - end) < 0.02) mesh.position.y = end
      renderSoon()
    }
    if (time < data.until) renderSoon()
    mesh.material.emissive.setHex(down ? 0x325337 : mesh === hovered ? 0x12221c : 0)
  }
  renderer.render(scene, camera)
}

function preset(top = false) {
  mode = top ? 'top' : 'angle'
  Object.assign(target, initialPose())
  $('#angle').setAttribute('aria-pressed', !top)
  $('#top').setAttribute('aria-pressed', top)
  zoomTo(1)
}
function zoomTo(value, cx = 0, cy = 0) {
  const zoom = clamp(value, 0.5, 5)
  target.x = cx + ((target.x - cx) * zoom) / target.zoom
  target.y = cy + ((target.y - cy) * zoom) / target.zoom
  target.zoom = zoom
  $('main').classList.toggle('zoomed', zoom > 1.15)
  $('output').textContent = Math.round(100 * zoom) + '%'
  $('#out').disabled = zoom === 0.5
  $('#in').disabled = zoom === 5
  clearHover()
  renderSoon()
}

const ray = new THREE.Raycaster()
function pick(x, y) {
  ray.setFromCamera({ x: (x * 2) / canvas.clientWidth - 1, y: 1 - (y * 2) / canvas.clientHeight }, camera)
  return ray.intersectObjects(caps, false)[0]?.object
}
function clearHover() {
  clearTimeout(hoverTimer)
  loupe.hidden = true
  hovered = null
  canvas.style.cursor = ''
  renderSoon()
}
function hover(x, y, mesh) {
  if (hovered === mesh) return
  clearHover()
  if (!mesh) return
  canvas.style.cursor = 'pointer'
  hovered = mesh
  renderSoon()
  hoverTimer = setTimeout(() => {
    const { src, color, w, d, label } = mesh.userData.key
    loupe.firstElementChild.alt = label
    const width = Math.min(w * 6.5, 320, innerWidth - 20)
    const height = (width * d) / w
    loupe.firstElementChild.src = src
    Object.assign(loupe.style, {
      backgroundColor: color,
      width: width + 'px',
      left: clamp(x - width / 2, 10, innerWidth - width - 10) + 'px',
      top: (y > height + 40 ? y - height - 32 : Math.min(y + 32, innerHeight - height - 10)) + 'px',
    })
    loupe.hidden = false
  }, 480)
}

const pointers = new Map()
let drag
function pinch() {
  const [a, b] = pointers.values()
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, span: Math.hypot(a.x - b.x, a.y - b.y) }
}
canvas.onpointerdown = (e) => {
  if (!ready || pointers.size >= 2) return
  canvas.setPointerCapture(e.pointerId)
  pointers.set(e.pointerId, e)
  clearHover()
  if (pointers.size > 1) {
    if (drag.mesh) drag.mesh.userData.held = false
    drag = { ...pinch(), moved: true }
    return
  }
  drag = { x: e.x, y: e.y, pan: e.shiftKey || e.button !== 0, mesh: pick(e.x, e.y) }
  if (e.pointerType === 'touch') hover(e.x, e.y, drag.mesh)
  else if (!drag.pan && drag.mesh) {
    // Defer the click sound until release so dragging stays silent.
    drag.mesh.userData.held = true
    renderSoon()
  }
}
canvas.onpointermove = (e) => {
  if (!ready) return
  if (!pointers.has(e.pointerId)) {
    if (!pointers.size && e.pointerType === 'mouse') hover(e.x, e.y, pick(e.x, e.y))
    return
  }
  pointers.set(e.pointerId, e)
  const multi = pointers.size > 1
  const point = multi ? pinch() : e
  const dx = point.x - drag.x,
    dy = point.y - drag.y
  if (!drag.moved && Math.hypot(dx, dy) < 4) return
  clearHover()
  if (drag.mesh) drag.mesh.userData.held = false
  if (multi || drag.pan) {
    if (multi && drag.span)
      zoomTo((target.zoom * point.span) / drag.span, point.x - centerX, point.y - centerY)
    target.x += dx
    target.y += dy
  } else {
    mode = null
    target.yaw -= dx * 0.006
    target.tilt = clamp(target.tilt - dy * 0.006, 0.0001, 1.47)
    $('#angle').setAttribute('aria-pressed', false)
    $('#top').setAttribute('aria-pressed', false)
  }
  drag = { ...drag, x: point.x, y: point.y, span: point.span, moved: true }
}
canvas.onpointerup = canvas.onpointercancel = (e) => {
  if (!pointers.delete(e.pointerId)) return
  if (drag.mesh) drag.mesh.userData.held = false
  if (e.type === 'pointerup' && !drag.moved && !drag.pan && drag.mesh && loupe.hidden)
    press(drag.mesh.userData.code)
  clearHover()
  const [other] = pointers.values()
  if (other) drag = { x: other.x, y: other.y, moved: true, pan: true }
}
canvas.onpointerleave = clearHover
canvas.oncontextmenu = (e) => e.preventDefault()
canvas.ondblclick = (e) => {
  if (!pick(e.x, e.y)) preset()
}
canvas.onwheel = (e) => {
  e.preventDefault()
  if (!ready || centerX == null) return
  const speed = e.ctrlKey ? 0.009 : e.deltaMode === 1 ? 0.045 : 0.0014
  zoomTo(target.zoom * Math.exp(-e.deltaY * speed), e.x - centerX, e.y - centerY)
}

let audio,
  sound = false
function clickSound(space) {
  if (!sound) return
  const start = audio.currentTime
  for (const freq of [330, 890, 3200]) {
    const osc = audio.createOscillator()
    const gain = audio.createGain()
    osc.frequency.value = freq * (space ? 0.65 : 1) * (1 + Math.random() * 0.06)
    gain.gain.setValueAtTime(0.055, start)
    gain.gain.exponentialRampToValueAtTime(0.0001, start + (freq > 1000 ? 0.013 : 0.047))
    osc.connect(gain).connect(audio.destination)
    osc.start(start)
    osc.stop(start + 0.05)
  }
}
function press(code) {
  keys.get(code).userData.until = performance.now() + 115
  toggleLock(code)
  clickSound(code === 'Space')
  renderSoon()
}
window.onkeydown = (e) => {
  if (!ready || guide.open || !keys.has(e.code) || e.repeat) return
  if (e.target.closest('button') && ['Space', 'Enter'].includes(e.code)) return
  pressed.add(e.code)
  press(e.code)
}
window.onkeyup = (e) => {
  pressed.delete(e.code)
  renderSoon()
}
window.onblur = () => {
  pressed.clear()
  pointers.clear()
  if (drag?.mesh) drag.mesh.userData.held = false
  clearHover()
}
$('#in').onclick = () => zoomTo(target.zoom + 0.25)
$('#out').onclick = () => zoomTo(target.zoom - 0.25)
$('#top').onclick = () => preset(true)
$('#angle').onclick = $('#reset').onclick = () => preset()
$('#help').onclick = () => guide.showModal()
$('#close').onclick = () => guide.close()
guide.onclick = (e) => {
  const box = guide.getBoundingClientRect()
  if (e.x < box.left || e.x > box.right || e.y < box.top || e.y > box.bottom) guide.close()
}
// Pointer clicks should not redirect the next Space or Enter to a toolbar button.
document.addEventListener('click', (e) => {
  if (e.detail && !guide.open) e.target.closest('button')?.blur()
})
$('#sound').onclick = (e) => {
  audio ??= new AudioContext()
  audio.resume()
  sound = !sound
  e.currentTarget.setAttribute('aria-pressed', sound)
  $('#sound span').textContent = sound ? 'Sound on' : 'Sound off'
  clickSound(false)
}
if (!document.fullscreenEnabled) $('#expand').remove()
else {
  $('#expand').onclick = () =>
    document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()
  document.onfullscreenchange = () => $('#expand').setAttribute('aria-pressed', !!document.fullscreenElement)
}

const finishes = document.querySelectorAll('[data-name]')
async function applyFinish(name) {
  for (const button of finishes) button.setAttribute('aria-pressed', button.dataset.name === name)
  try {
    if (!(await setFinish(name))) return
    if (!ready) resize()
    ready = true
    $('#status').hidden = true
    renderSoon()
  } catch (error) {
    $('#status').textContent = 'Could not load the key artwork. Please reload.'
    $('#status').hidden = false
    console.error(error)
  }
}
for (const button of finishes) button.onclick = () => applyFinish(button.dataset.name)
window.addEventListener('resize', resize)
applyFinish('Phosphor')
