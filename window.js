import {
  ABI_VERSION, HEADER_WORDS, HEADER_BYTES, MAX_EDIT_BYTES,
  FLAG_RING, FLAG_QUIT, FLAG_HAS_FOCUS_VALUE, FLAG_MODAL, SURFACE_VISIBLE, SURFACE_OVERLAY, CTRL_OVERLAY,
  HEADER, STRIDE, A11Y, SURFACE, decodeWakeup,
} from './abi.js'
import { readRuns } from './render.js'
import { formatTrap } from './trap.js'

export { ABI_VERSION, HEADER_WORDS, MAX_EDIT_BYTES }

const EMPTY_U8 = new Uint8Array(0)
const MAX_I32 = 0x7fffffff
const MAX_U64 = 0xffffffffffffffffn
const MAX_U64_MS = Number(MAX_U64) / 1e6
const decoder = new TextDecoder('utf-8', { ignoreBOM: true })
const encoder = new TextEncoder()

// Converts milliseconds to a non-negative u64 nanosecond timestamp.
// Non-finite (`NaN`, `±Infinity`) and non-positive values clamp to `0n` instead of wrapping.
function msToNs(now) {
  if (typeof now !== 'number' || !Number.isFinite(now) || now <= 0) return 0n
  if (now >= MAX_U64_MS) return MAX_U64
  const ns = BigInt(Math.round(now * 1e6))
  return ns <= 0n ? 0n : ns > MAX_U64 ? MAX_U64 : ns
}

function toBasisU64(basis, fallback) {
  if (basis === undefined || basis === null) return fallback
  if (typeof basis === 'bigint') {
    if (basis < 0n || basis > MAX_U64) throw RangeError(`Invalid edit basis (${basis})`)
    return basis
  }
  if (typeof basis === 'number' && Number.isSafeInteger(basis) && basis >= 0) return BigInt(basis)
  throw RangeError(`Invalid edit basis (${basis})`)
}

// The control names, ordering, values and clipped positions all come from Blood.
// Every plane buffer grows lazily on demand via `blood_alloc` / `blood_free` so no
// fixed item cap exists and unused planes allocate nothing.
// Zen pilot host bridge (window.js fork of pkg/ui/web, MIT — see census §3):
// the surface Wasm is built with --allow-undefined so it can import the few
// acts Wasm cannot perform. The Blood host-ABI symbols (blood_ui_*) are dead
// in the web profile (proven by call counting: zero invocations across open
// and ticks); they are stubbed with a throwing tripwire so any future use
// surfaces immediately instead of failing silently. zen_storage_* are real:
// the byte store behind them is localStorage in the pure-web serving, and
// the shell's store (Capacitor Preferences / Tauri) in the wrapped servings.
let zenMemory = null
const zenStore = {
  get(key) { try { return localStorage.getItem(`zen:${key}`) } catch { return null } },
  set(key, value) { try { localStorage.setItem(`zen:${key}`, value) } catch { /* session-only */ } },
  remove(key) { try { localStorage.removeItem(`zen:${key}`) } catch { /* ignore */ } },
  keys() {
    const out = []
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i)
        if (k !== null && k.startsWith('zen:')) out.push(k.slice(4))
      }
    } catch { /* ignore */ }
    return out
  },
}
let zenAudioCtx = null
let zenWakeLock = null
let zenPendingFile = null
let zenAudioEl = null
let zenFileInput = null

function zenBytes(ptr, len) {
  const m = new Uint8Array(zenMemory.buffer)
  return m.subarray((ptr >>> 0), (ptr >>> 0) + (len >>> 0))
}
function zenText(ptr, len) {
  return new TextDecoder().decode(zenBytes(ptr, len).slice())
}
function zenWriteText(outPtr, outLen, text, offset) {
  const enc = new TextEncoder().encode(text)
  const start = offset >>> 0
  if (start >= enc.length) return 0
  const n = Math.min(enc.length - start, outLen >>> 0)
  new Uint8Array(zenMemory.buffer).set(enc.subarray(start, start + n), outPtr >>> 0)
  return n
}

const zenImports = {
  env: {
    blood_ui_gpu_fence: () => { throw Error('blood_ui_gpu_fence: host ABI unused in web profile') },
    blood_ui_present_frame: () => { throw Error('blood_ui_present_frame: host ABI unused in web profile') },
    blood_ui_toggle_fullscreen: () => { throw Error('blood_ui_toggle_fullscreen: host ABI unused in web profile') },
    blood_ui_measure_text: () => { throw Error('blood_ui_measure_text: host ABI unused in web profile') },
    blood_ui_a11y_update: () => { throw Error('blood_ui_a11y_update: host ABI unused in web profile') },
    blood_ui_font_metrics: () => { throw Error('blood_ui_font_metrics: host ABI unused in web profile') },
    blood_ui_set_ime_cursor: () => { throw Error('blood_ui_set_ime_cursor: host ABI unused in web profile') },
    blood_ui_set_overlay_hits: () => { throw Error('blood_ui_set_overlay_hits: host ABI unused in web profile') },
    zen_storage_set: (kPtr, kLen, vPtr, vLen) => {
      zenStore.set(zenText(kPtr, kLen), zenText(vPtr, vLen))
    },
    zen_storage_remove: (kPtr, kLen) => { zenStore.remove(zenText(kPtr, kLen)) },
    zen_storage_count: () => zenStore.keys().length,
    zen_storage_key_at: (index, oPtr, oLen) => {
      const keys = zenStore.keys()
      if ((index >>> 0) >= keys.length) return 0
      return zenWriteText(oPtr, oLen, keys[index >>> 0], 0)
    },
    zen_storage_len: (kPtr, kLen) => {
      const v = zenStore.get(zenText(kPtr, kLen))
      return v === null ? 0 : new TextEncoder().encode(v).length
    },
    zen_storage_get: (kPtr, kLen, offset, oPtr, oLen) => {
      const v = zenStore.get(zenText(kPtr, kLen))
      if (v === null) return 0
      return zenWriteText(oPtr, oLen, v, offset)
    },
    zen_play_pcm: (pPtr, pLen) => {
      try {
        if (!zenAudioCtx) {
          const AC = window.AudioContext || window.webkitAudioContext
          if (!AC) return
          zenAudioCtx = new AC()
        }
        if (zenAudioCtx.state === 'suspended') zenAudioCtx.resume().catch(() => {})
        const bytes = zenBytes(pPtr, pLen).slice()
        const samples = new Float32Array(bytes.buffer, 0, Math.floor(bytes.length / 4))
        if (samples.length === 0) return
        const buf = zenAudioCtx.createBuffer(1, samples.length, 44100)
        buf.copyToChannel(samples, 0)
        const src = zenAudioCtx.createBufferSource()
        src.buffer = buf
        src.connect(zenAudioCtx.destination)
        src.start()
      } catch { /* audio unavailable: the cue is skipped, like the classic */ }
    },
    zen_vibrate: (pPtr, pLen) => {
      try {
        const pattern = JSON.parse(zenText(pPtr, pLen))
        if (navigator.vibrate) navigator.vibrate(pattern)
      } catch { /* unsupported: no-op */ }
    },
    zen_keep_awake: (on) => {
      try {
        if (on) {
          if (!zenWakeLock && navigator.wakeLock) {
            navigator.wakeLock.request('screen').then((lock) => { zenWakeLock = lock }).catch(() => {})
          }
        } else if (zenWakeLock) {
          zenWakeLock.release().catch(() => {})
          zenWakeLock = null
        }
      } catch { /* unsupported: no-op */ }
    },
    zen_soundscape_play: (tPtr, tLen, volumeMilli) => {
      try {
        if (!zenAudioEl) { zenAudioEl = new Audio(); zenAudioEl.loop = true }
        const track = zenText(tPtr, tLen)
        const src = `assets/${track}.mp3`
        if (!zenAudioEl.src.endsWith(src)) zenAudioEl.src = src
        zenAudioEl.volume = Math.min(1, Math.max(0, (volumeMilli >>> 0) / 1000))
        zenAudioEl.play().catch(() => {})
      } catch { /* no audio: the session continues silently */ }
    },
    zen_soundscape_stop: () => { try { if (zenAudioEl) zenAudioEl.pause() } catch { /* ignore */ } },
    zen_clipboard_set: (tPtr, tLen) => {
      try {
        const text = zenText(tPtr, tLen)
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).catch(() => {})
      } catch { /* clipboard unavailable in this context */ }
    },
    zen_wall_now_ms: () => Date.now(),
    zen_tz_offset_min: () => -new Date().getTimezoneOffset(),
    zen_download_file: (nPtr, nLen, tPtr, tLen) => {
      try {
        const blob = new Blob([zenText(tPtr, tLen)], { type: 'application/json' })
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = zenText(nPtr, nLen)
        a.click()
        setTimeout(() => URL.revokeObjectURL(url), 5000)
      } catch { /* ignore */ }
    },
    zen_pick_file: () => {
      if (!zenFileInput) {
        zenFileInput = document.createElement('input')
        zenFileInput.type = 'file'
        zenFileInput.accept = '.json,application/json'
        zenFileInput.style.display = 'none'
        zenFileInput.addEventListener('change', () => {
          const f = zenFileInput.files && zenFileInput.files[0]
          if (f) f.text().then((t) => { zenPendingFile = t }).catch(() => {})
          zenFileInput.value = ''
        })
        document.body.appendChild(zenFileInput)
      }
      zenFileInput.click()
    },
    zen_take_file_len: () => (zenPendingFile === null ? 0 : new TextEncoder().encode(zenPendingFile).length),
    zen_take_file: (offset, oPtr, oLen) => {
      if (zenPendingFile === null) return 0
      return zenWriteText(oPtr, oLen, zenPendingFile, offset)
    },
    zen_take_file_done: () => { zenPendingFile = null },
  },
}

export async function openWindow(bytes, width, height, reduced) {
  const { instance: { exports: e } } = await WebAssembly.instantiate(bytes, zenImports)
  zenMemory = e.memory
  let dead = false
  let lastFocus = 0n
  let lastFocusRev = 0n

  // Only a genuine Wasm trap (`WebAssembly.RuntimeError`) poisons the instance as dead;
  // JS-side validation or allocation errors leave the surface usable.
  function guard(fn) {
    if (dead) throw Error('Blood Wasm surface trapped and must be reopened')
    try {
      return fn()
    } catch (err) {
      if (err instanceof WebAssembly.RuntimeError) {
        dead = true
        throw formatTrap(e, err)
      }
      throw err
    }
  }

  function alloc(bytesLen) {
    if (!Number.isSafeInteger(bytesLen) || bytesLen <= 0 || bytesLen > MAX_I32) {
      throw RangeError(`Wasm allocation size exceeds 32-bit limit (${bytesLen} bytes)`)
    }
    const ptr = e.blood_alloc(bytesLen, 16) >>> 0
    if (!ptr) throw Error(`Wasm allocation failed (${bytesLen} bytes)`)
    if (ptr + bytesLen > e.memory.buffer.byteLength) {
      throw RangeError(`Wasm allocation out of bounds (${bytesLen} bytes at ${ptr})`)
    }
    return ptr
  }

  function makePlane(stride, readFn) {
    return { stride, readFn, ptr: 0, cap: 0 }
  }

  function ensurePlane(plane, count) {
    if (!Number.isSafeInteger(count) || count < 0 || count > 0xffffffff) {
      throw RangeError(`Invalid plane count (${count})`)
    }
    if (count <= plane.cap) return
    let next = plane.cap > 0 ? plane.cap : 16
    while (next < count) next *= 2
    let bytesLen = next * plane.stride
    if (!Number.isSafeInteger(bytesLen) || bytesLen > MAX_I32) {
      const exact = count * plane.stride
      if (!Number.isSafeInteger(exact) || exact > MAX_I32) {
        throw RangeError(`Plane byte size exceeds 32-bit limit (${count} * ${plane.stride})`)
      }
      next = count
      bytesLen = exact
    }
    if (plane.ptr) {
      e.blood_free(plane.ptr, plane.cap * plane.stride)
      plane.ptr = 0
      plane.cap = 0
    }
    const ptr = alloc(bytesLen)
    plane.ptr = ptr
    plane.cap = next
  }

  // Returns the number of valid items written into `plane.ptr` (in `0..count`).
  // `read_surface_*` copies only when `cap >= n` and returns `n` (or `0` on failure),
  // so `got > plane.cap` means zero items were copied and stale heap bytes must stay hidden.
  function pull(plane, count) {
    if (count === 0) return 0
    ensurePlane(plane, count)
    const got = plane.readFn(handle, plane.ptr, plane.cap) >>> 0
    if (got > plane.cap) return 0
    return got < count ? got : count
  }

  if (typeof e.__wasm_call_ctors === 'function') guard(() => e.__wasm_call_ctors())
  const handle = guard(() => e.open_surface(width, height, reduced ? 1 : 0))
  if (!handle) throw Error('Failed to open window')

  let headerPtr
  try {
    headerPtr = guard(() => alloc(HEADER_BYTES))
  } catch (err) {
    if (!dead && typeof e.close_surface === 'function') {
      try { e.close_surface(handle) } catch {}
    }
    throw err
  }
  const planes = {
    quads: makePlane(STRIDE.quad, e.read_surface_quads),
    tris: makePlane(STRIDE.tri, e.read_surface_tris),
    icons: makePlane(STRIDE.icon, e.read_surface_icons),
    runs: makePlane(STRIDE.run, e.read_surface_runs),
    glyphs: makePlane(STRIDE.glyph, e.read_surface_glyphs),
    strokes: makePlane(STRIDE.stroke, e.read_surface_strokes),
    images: makePlane(STRIDE.image, e.read_surface_images),
    clips: makePlane(STRIDE.clip, e.read_surface_clips),
    text: makePlane(1, e.read_surface_text),
    controls: makePlane(STRIDE.control, e.read_surface_controls),
    names: makePlane(1, e.read_surface_names),
    surfaces: makePlane(STRIDE.surface, e.read_surface_surfaces),
    input: makePlane(1, null),
  }

  // Zero-copy view directly into Wasm linear memory. Valid only until the next `step()`,
  // `edit()`, or `close()` call, which may reuse the buffer or detach `memory.buffer` on
  // `memory.grow`. Callers keeping bytes across frames must copy with `.slice()`.
  function viewBytes(plane, count) {
    if (count === 0 || !plane.ptr) return EMPTY_U8
    return new Uint8Array(e.memory.buffer, plane.ptr, count * plane.stride)
  }

  function readControls(buffer, count, nameBytes) {
    const controls = []
    for (let i = 0; i < count; i++) {
      const p = planes.controls.ptr + i * STRIDE.control
      const d = new DataView(buffer, p, STRIDE.control)
      const at = d.getUint32(A11Y.labelAt, true), len = d.getUint32(A11Y.labelLen, true)
      const vat = d.getUint32(A11Y.valueAt, true), vlen = d.getUint32(A11Y.valueLen, true)
      if (at + len > nameBytes || vat + vlen > nameBytes) throw Error('Invalid name range')
      const flags = d.getUint8(A11Y.flags)
      controls.push({
        id: d.getBigUint64(A11Y.id, true),
        role: d.getUint8(A11Y.role),
        flags,
        overlay: !!(flags & CTRL_OVERLAY),
        posInSet: d.getUint32(A11Y.posInSet, true),
        setSize: d.getUint32(A11Y.setSize, true),
        value: decoder.decode(new Uint8Array(buffer, planes.names.ptr + vat, vlen)),
        name: decoder.decode(new Uint8Array(buffer, planes.names.ptr + at, len)),
        rect: new Float32Array(buffer, p + A11Y.x, 4).slice(),
      })
    }
    return controls
  }

  function readSurfaces(buffer, count) {
    const out = []
    for (let i = 0; i < count; i++) {
      const p = planes.surfaces.ptr + i * STRIDE.surface
      const d = new DataView(buffer, p, STRIDE.surface)
      const flags = d.getUint32(SURFACE.flags, true)
      out.push({
        slotId: d.getUint32(SURFACE.slotId, true),
        visible: !!(flags & SURFACE_VISIBLE),
        overlay: !!(flags & SURFACE_OVERLAY),
        rect: [d.getFloat32(SURFACE.x, true), d.getFloat32(SURFACE.y, true), d.getFloat32(SURFACE.w, true), d.getFloat32(SURFACE.h, true)],
        radii: [d.getFloat32(SURFACE.tl, true), d.getFloat32(SURFACE.tr, true), d.getFloat32(SURFACE.br, true), d.getFloat32(SURFACE.bl, true)],
        clip: [d.getFloat32(SURFACE.clipX, true), d.getFloat32(SURFACE.clipY, true), d.getFloat32(SURFACE.clipW, true), d.getFloat32(SURFACE.clipH, true)],
      })
    }
    return out
  }

  return {
    get dead() { return dead },
    edit(now, id, command, anchor, caret, data = '', basis = undefined) {
      const payload = encoder.encode(data)
      if (payload.length > MAX_EDIT_BYTES) return false
      const nowNs = msToNs(now)
      const basisRev = toBasisU64(basis, id === lastFocus ? lastFocusRev : 0n)
      return guard(() => {
        ensurePlane(planes.input, Math.max(payload.length, 1))
        if (payload.length > 0) new Uint8Array(e.memory.buffer, planes.input.ptr, payload.length).set(payload)
        return !!e.edit_surface(
          handle, id, nowNs, basisRev, command, anchor, caret,
          planes.input.ptr, payload.length,
        )
      })
    },
    close() {
      if (dead) return
      dead = true
      e.close_surface(handle)
      e.blood_free(headerPtr, HEADER_BYTES)
      for (const plane of Object.values(planes)) {
        if (plane.ptr) {
          e.blood_free(plane.ptr, plane.cap * plane.stride)
          plane.ptr = 0
          plane.cap = 0
        }
      }
    },
    // Returns the stepped frame snapshot. Borrowed `Uint8Array` plane views are invalidated
    // (or detached if Wasm linear memory grows) on the next `step()`, `edit()`, or `close()`.
    step(now, kind = 0, mods = 0, a = 0, b = 0) {
      const nowNs = msToNs(now)
      return guard(() => {
        const ok = e.step_surface(
          handle, nowNs, kind, mods, a, b, headerPtr, HEADER_WORDS,
        )
        if (!ok) throw Error('Surface rejected frame')
        const hv = new DataView(e.memory.buffer, headerPtr, HEADER_BYTES)
        const abi = hv.getUint32(HEADER.abi, true)
        if (abi !== ABI_VERSION) throw Error(`Unsupported ui_web ABI version ${abi}`)
        const flags = hv.getUint32(HEADER.flags, true)
        const wantQuads = hv.getUint32(HEADER.quads, true)
        const wantTris = hv.getUint32(HEADER.tris, true)
        const wantIcons = hv.getUint32(HEADER.icons, true)
        const wantRuns = hv.getUint32(HEADER.runs, true)
        const wantGlyphs = hv.getUint32(HEADER.glyphs, true)
        const wantStrokes = hv.getUint32(HEADER.strokes, true)
        const wantImages = hv.getUint32(HEADER.images, true)
        const wantClips = hv.getUint32(HEADER.clips, true)
        const wantText = hv.getUint32(HEADER.textBytes, true)
        const wantCtrl = hv.getUint32(HEADER.controls, true)
        const wantNames = hv.getUint32(HEADER.nameBytes, true)
        const wantSurf = hv.getUint32(HEADER.surfaces, true)
        const focus = hv.getBigUint64(HEADER.focus, true)
        const deadlineNs = hv.getBigUint64(HEADER.deadlineNs, true)
        const anchor = hv.getUint32(HEADER.selectionAnchor, true)
        const caret = hv.getUint32(HEADER.selectionCaret, true)
        const glassLayers = hv.getUint32(HEADER.glassLayers, true)
        const glyphLayers = hv.getUint32(HEADER.glyphLayers, true)
        const focusRev = hv.getBigUint64(HEADER.focusRev, true)
        const hasFocusValue = !(flags & FLAG_QUIT) && !!(flags & FLAG_HAS_FOCUS_VALUE)
        const focusValueAt = hasFocusValue ? hv.getUint32(HEADER.focusValueAt, true) : 0
        const focusValueLen = hasFocusValue ? hv.getUint32(HEADER.focusValueLen, true) : 0

        const nq = pull(planes.quads, wantQuads)
        const nt = pull(planes.tris, wantTris)
        const ni = pull(planes.icons, wantIcons)
        const nr = pull(planes.runs, wantRuns)
        const ng = pull(planes.glyphs, wantGlyphs)
        const ns = pull(planes.strokes, wantStrokes)
        const nim = pull(planes.images, wantImages)
        const nc = pull(planes.clips, wantClips)
        const ntext = pull(planes.text, wantText)
        const nctrl = pull(planes.controls, wantCtrl)
        const nnames = pull(planes.names, wantNames)
        const nsurf = pull(planes.surfaces, wantSurf)

        // Refresh memory.buffer after any blood_alloc that may have called memory.grow.
        const buffer = e.memory.buffer
        const clips = viewBytes(planes.clips, nc)
        const controls = readControls(buffer, nctrl, nnames)
        const surfaces = readSurfaces(buffer, nsurf)
        const runs = readRuns(buffer, planes.runs.ptr, nr, planes.text.ptr, ntext, clips, nc)
        let focusValue = null
        if (hasFocusValue) {
          if (focusValueAt + focusValueLen > ntext) throw Error('Invalid focus value range')
          focusValue = focusValueLen > 0
            ? decoder.decode(new Uint8Array(buffer, planes.text.ptr + focusValueAt, focusValueLen))
            : ''
        }
        lastFocus = focus
        lastFocusRev = focusRev
        return {
          abi,
          quit: !!(flags & FLAG_QUIT),
          selection: [anchor, caret],
          controls,
          surfaces,
          ring: !!(flags & FLAG_RING),
          modal: !(flags & FLAG_QUIT) && !!(flags & FLAG_MODAL),
          wakeup: decodeWakeup(flags, deadlineNs),
          focus,
          focusRev,
          focusValue,
          glassLayers,
          glyphLayers,
          memoryBytes: buffer.byteLength,
          quads: viewBytes(planes.quads, nq), count: nq,
          tris: viewBytes(planes.tris, nt), triCount: nt,
          icons: viewBytes(planes.icons, ni), iconCount: ni,
          glyphs: viewBytes(planes.glyphs, ng), glyphCount: ng,
          strokes: viewBytes(planes.strokes, ns), strokeCount: ns,
          images: viewBytes(planes.images, nim), imageCount: nim,
          clips, clipCount: nc,
          text: viewBytes(planes.text, ntext), textBytes: ntext,
          names: viewBytes(planes.names, nnames), nameBytes: nnames,
          runBytes: viewBytes(planes.runs, nr),
          runs,
        }
      })
    },
  }
}
