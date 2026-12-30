import phosphor from '../../Phosphor/key-index.csv?raw'
import sandstone from '../../Sandstone/key-index.csv?raw'

const art = import.meta.glob('../../{Phosphor,Sandstone}/*.svg', {
  eager: true,
  import: 'default',
  query: '?url',
})

// KeyboardEvent.code follows the physical position, including on QWERTZ.
const codes = `
  Escape F1 F2 F3 F4 F5 F6 F7 F8 F9 F10 F11 F12
  Backquote Digit1 Digit2 Digit3 Digit4 Digit5 Digit6 Digit7 Digit8 Digit9 Digit0 Minus Equal Backspace
  Tab KeyQ KeyW KeyE KeyR KeyT KeyY KeyU KeyI KeyO KeyP BracketLeft BracketRight Enter
  CapsLock KeyA KeyS KeyD KeyF KeyG KeyH KeyJ KeyK KeyL Semicolon Quote Backslash
  ShiftLeft IntlBackslash KeyZ KeyX KeyC KeyV KeyB KeyN KeyM Comma Period Slash ShiftRight
  ControlLeft MetaLeft AltLeft Space AltRight MetaRight ContextMenu ControlRight
  PrintScreen ScrollLock Pause Insert Home PageUp Delete End PageDown ArrowLeft ArrowDown ArrowRight ArrowUp
  NumLock NumpadDivide NumpadMultiply NumpadSubtract Numpad7 Numpad8 Numpad9 NumpadAdd
  Numpad4 Numpad5 Numpad6 Numpad1 Numpad2 Numpad3 NumpadEnter Numpad0 NumpadDecimal
`
  .trim()
  .split(/\s+/)

export const pitch = 19.05
export const width = 22.5 * pitch
export const depth = 6.5 * pitch

function readLayout(name, csv) {
  return csv
    .trim()
    .split(/\r?\n/)
    .slice(1)
    .map((line, index) => {
      const [file, , label, , , left, top, w, d, color] = line.split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/)
      const src = art[`../../${name}/${file}`]
      if (!src || !codes[index]) throw new Error(`Invalid key index: ${file}`)
      return {
        code: codes[index],
        src,
        color,
        label: label.replaceAll('"', '').replace(/^key /, ''),
        x: +left + (w - width) / 2,
        z: +top + (d - depth) / 2,
        w: +w,
        d: +d,
      }
    })
}

export const layouts = {
  Phosphor: readLayout('Phosphor', phosphor),
  Sandstone: readLayout('Sandstone', sandstone),
}
