<template>
  <dialog
    ref="dialog"
    class="product-viewer"
    :aria-label="copy.viewer"
    @click.self="close"
    @cancel.prevent="close"
    @close="onClosed"
    @wheel="onWheel"
  >
    <div
      ref="stage"
      class="viewer-stage"
      :class="{ zoomed: scale > 1, dragging }"
      @pointerdown="onPointerDown"
      @pointermove="onPointerMove"
      @pointerup="onPointerUp"
      @pointercancel="onPointerUp"
      @dblclick="onDoubleClick"
    >
      <img
        v-if="current"
        v-show="!failed"
        ref="image"
        class="viewer-image"
        :src="current"
        :alt="alt"
        :style="imageStyle"
        draggable="false"
        @dragstart.prevent
        @load="failed = false"
        @error="failed = true"
      />
      <p v-if="failed" class="viewer-failed" role="status">{{ copy.failed }}</p>
    </div>
    <button v-if="images.length > 1" type="button" class="viewer-nav viewer-prev" :aria-label="copy.previous" @click.stop="step(-1)">
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6" /></svg>
    </button>
    <button v-if="images.length > 1" type="button" class="viewer-nav viewer-next" :aria-label="copy.next" @click.stop="step(1)">
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6" /></svg>
    </button>
    <span v-if="images.length > 1" class="viewer-counter">{{ index + 1 }} / {{ images.length }}</span>
    <div class="viewer-controls" role="group" :aria-label="copy.controls">
      <button type="button" class="viewer-zoom-out" :aria-label="copy.zoomOut" @click.stop="zoomTo(scale / ZOOM_STEP)">−</button>
      <button type="button" class="viewer-reset" :aria-label="copy.reset" @click.stop="reset()">{{ Math.round(scale * 100) }}%</button>
      <button type="button" class="viewer-zoom-in" :aria-label="copy.zoomIn" @click.stop="zoomTo(scale * ZOOM_STEP)">+</button>
    </div>
    <button ref="closeButton" type="button" class="viewer-close" :aria-label="copy.close" @click.stop="close">×</button>
  </dialog>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import type { PortalLocale } from '../../i18n/locale'

const props = defineProps<{ locale: PortalLocale }>()
const labels = {
  zh: { viewer: '产品图片查看器', close: '关闭', previous: '上一张', next: '下一张', zoomIn: '放大', zoomOut: '缩小', reset: '还原缩放', controls: '缩放控制', image: '产品图片', failed: '图片暂时无法加载' },
  en: { viewer: 'Product image viewer', close: 'Close', previous: 'Previous image', next: 'Next image', zoomIn: 'Zoom in', zoomOut: 'Zoom out', reset: 'Reset zoom', controls: 'Zoom controls', image: 'Product image', failed: 'Image unavailable' },
  ru: { viewer: 'Просмотр изображения товара', close: 'Закрыть', previous: 'Предыдущее изображение', next: 'Следующее изображение', zoomIn: 'Увеличить', zoomOut: 'Уменьшить', reset: 'Сбросить масштаб', controls: 'Масштаб', image: 'Изображение товара', failed: 'Изображение недоступно' }
} as const
const copy = computed(() => labels[props.locale])

const MIN_SCALE = 1
const MAX_SCALE = 5
const ZOOM_STEP = 1.25
const DOUBLE_TAP_SCALE = 2.5

const dialog = ref<HTMLDialogElement | null>(null)
const stage = ref<HTMLElement | null>(null)
const image = ref<HTMLImageElement | null>(null)
const closeButton = ref<HTMLButtonElement | null>(null)
const images = ref<string[]>([])
const index = ref(0)
const scale = ref(1)
const tx = ref(0)
const ty = ref(0)
const failed = ref(false)
const dragging = ref(false)
let trigger: HTMLElement | null = null
let previousOverflow = ''
let dragStart: { id: number; x: number; y: number; tx: number; ty: number } | null = null
let pinchStart: { distance: number; midX: number; midY: number; scale: number; tx: number; ty: number } | null = null
let moved = false
let downOnImage = false
let lastTap = 0
let lastTapX = 0
let lastTapY = 0
const pointers = new Map<number, { x: number; y: number }>()

const current = computed(() => images.value[index.value] || '')
const alt = computed(() => copy.value.image + ' ' + (index.value + 1))
const imageStyle = computed(() => ({
  transform: `translate3d(${tx.value}px, ${ty.value}px, 0) scale(${scale.value})`
}))

function clampScale(value: number) {
  return Math.min(MAX_SCALE, Math.max(MIN_SCALE, value))
}

function clampPan() {
  if (scale.value <= MIN_SCALE + 0.001) { tx.value = 0; ty.value = 0; return }
  const el = image.value
  const area = stage.value
  if (!el || !area) return
  const maxX = Math.max(0, (el.offsetWidth * scale.value - area.clientWidth) / 2)
  const maxY = Math.max(0, (el.offsetHeight * scale.value - area.clientHeight) / 2)
  tx.value = Math.min(maxX, Math.max(-maxX, tx.value))
  ty.value = Math.min(maxY, Math.max(-maxY, ty.value))
}

function reset() {
  scale.value = 1
  tx.value = 0
  ty.value = 0
  dragging.value = false
}

function zoomTo(nextScale: number, clientX?: number, clientY?: number) {
  const area = stage.value
  const next = clampScale(nextScale)
  const previous = scale.value
  if (!area || next === previous) {
    scale.value = next
    if (next <= MIN_SCALE) { tx.value = 0; ty.value = 0 }
    return
  }
  const rect = area.getBoundingClientRect()
  const px = clientX === undefined ? 0 : clientX - rect.left - rect.width / 2
  const py = clientY === undefined ? 0 : clientY - rect.top - rect.height / 2
  const ratio = next / previous
  tx.value = px - (px - tx.value) * ratio
  ty.value = py - (py - ty.value) * ratio
  scale.value = next
  if (next <= MIN_SCALE) { tx.value = 0; ty.value = 0 } else clampPan()
}

function onWheel(event: WheelEvent) {
  if (!dialog.value?.open || failed.value) return
  event.preventDefault()
  zoomTo(scale.value * Math.exp(-event.deltaY * 0.0015), event.clientX, event.clientY)
}

function toggleScaleAt(clientX: number, clientY: number) {
  if (scale.value > 1.01) reset()
  else zoomTo(DOUBLE_TAP_SCALE, clientX, clientY)
}

function onDoubleClick(event: MouseEvent) {
  if (failed.value) return
  toggleScaleAt(event.clientX, event.clientY)
}


function onPointerDown(event: PointerEvent) {
  if (failed.value) return
  if (event.pointerType === 'mouse' && event.button !== 0) return
  pointers.set(event.pointerId, { x: event.clientX, y: event.clientY })
  stage.value?.setPointerCapture?.(event.pointerId)
  if (pointers.size === 1) {
    moved = false
    downOnImage = event.target === image.value
    dragStart = { id: event.pointerId, x: event.clientX, y: event.clientY, tx: tx.value, ty: ty.value }
    dragging.value = scale.value > 1
  } else if (pointers.size === 2) {
    moved = true
    dragStart = null
    dragging.value = false
    const points = Array.from(pointers.values())
    const a = points[0]!
    const b = points[1]!
    pinchStart = {
      distance: Math.hypot(a.x - b.x, a.y - b.y),
      midX: (a.x + b.x) / 2,
      midY: (a.y + b.y) / 2,
      scale: scale.value,
      tx: tx.value,
      ty: ty.value
    }
  }
}

function onPointerMove(event: PointerEvent) {
  if (!pointers.has(event.pointerId)) return
  pointers.set(event.pointerId, { x: event.clientX, y: event.clientY })
  if (pointers.size >= 2 && pinchStart) {
    const points = Array.from(pointers.values())
    const a = points[0]!
    const b = points[1]!
    const area = stage.value
    if (!area || pinchStart.distance <= 0) return
    const distance = Math.hypot(a.x - b.x, a.y - b.y)
    const next = clampScale(pinchStart.scale * distance / pinchStart.distance)
    const rect = area.getBoundingClientRect()
    const startMidX = pinchStart.midX - rect.left - rect.width / 2
    const startMidY = pinchStart.midY - rect.top - rect.height / 2
    const midX = (a.x + b.x) / 2 - rect.left - rect.width / 2
    const midY = (a.y + b.y) / 2 - rect.top - rect.height / 2
    const imageX = (startMidX - pinchStart.tx) / pinchStart.scale
    const imageY = (startMidY - pinchStart.ty) / pinchStart.scale
    scale.value = next
    tx.value = midX - imageX * next
    ty.value = midY - imageY * next
    if (next <= MIN_SCALE) { tx.value = 0; ty.value = 0 } else clampPan()
    return
  }
  if (pointers.size === 1 && dragStart && dragStart.id === event.pointerId) {
    const dx = event.clientX - dragStart.x
    const dy = event.clientY - dragStart.y
    if (Math.hypot(dx, dy) > 4) moved = true
    if (scale.value > 1) {
      tx.value = dragStart.tx + dx
      ty.value = dragStart.ty + dy
      dragging.value = true
      clampPan()
    }
  }
}

function onPointerUp(event: PointerEvent) {
  if (!pointers.has(event.pointerId)) return
  pointers.delete(event.pointerId)
  try { stage.value?.releasePointerCapture?.(event.pointerId) } catch {}
  if (pointers.size < 2) pinchStart = null
  if (pointers.size === 1) {
    const remaining = Array.from(pointers.entries())[0]!
    dragStart = { id: remaining[0], x: remaining[1].x, y: remaining[1].y, tx: tx.value, ty: ty.value }
    dragging.value = scale.value > 1
    return
  }
  if (pointers.size === 0) {
    const wasDrag = moved
    dragging.value = false
    dragStart = null
    if (event.type === 'pointerup' && !wasDrag && !downOnImage) {
      close()
      return
    }
    if (event.type === 'pointerup' && event.pointerType !== 'mouse' && !wasDrag && downOnImage) {
      const now = Date.now()
      if (now - lastTap < 320 && Math.abs(event.clientX - lastTapX) < 30 && Math.abs(event.clientY - lastTapY) < 30) {
        lastTap = 0
        toggleScaleAt(event.clientX, event.clientY)
      } else {
        lastTap = now
        lastTapX = event.clientX
        lastTapY = event.clientY
      }
    }
  }
}

function step(delta: number) {
  if (images.value.length < 2) return
  index.value = (index.value + delta + images.value.length) % images.value.length
  failed.value = false
  reset()
}

function open(nextImages: string[], startIndex = 0) {
  const valid = nextImages.filter(Boolean)
  if (!valid.length) return
  images.value = valid
  index.value = Math.min(Math.max(0, startIndex), valid.length - 1)
  failed.value = false
  reset()
  const el = dialog.value
  if (!el) return
  if (!el.open) {
    trigger = document.activeElement instanceof HTMLElement ? document.activeElement : null
    previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    el.showModal()
  }
  nextTick(() => closeButton.value?.focus())
}

function close() {
  if (dialog.value?.open) dialog.value.close()
}

function onClosed() {
  reset()
  failed.value = false
  pointers.clear()
  dragStart = null
  pinchStart = null
  moved = false
  lastTap = 0
  document.body.style.overflow = previousOverflow
  trigger?.focus({ preventScroll: true })
  trigger = null
}

function onKeydown(event: KeyboardEvent) {
  if (!dialog.value?.open) return
  if (event.key === 'Escape') { event.preventDefault(); close(); return }
  if (event.key === '+' || event.key === '=') { event.preventDefault(); zoomTo(scale.value * ZOOM_STEP); return }
  if (event.key === '-' || event.key === '_') { event.preventDefault(); zoomTo(scale.value / ZOOM_STEP); return }
  if (event.key === '0') { event.preventDefault(); reset(); return }
  if (event.key === 'ArrowLeft') { event.preventDefault(); step(-1); return }
  if (event.key === 'ArrowRight') { event.preventDefault(); step(1) }
}

function onResize() {
  if (!dialog.value?.open) return
  reset()
  pointers.clear()
  dragStart = null
  pinchStart = null
}

onMounted(() => {
  window.addEventListener('keydown', onKeydown)
  window.addEventListener('resize', onResize)
})


onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown)
  window.removeEventListener('resize', onResize)
  if (dialog.value?.open) document.body.style.overflow = previousOverflow
})

defineExpose({ open })
</script>

<style scoped>
.product-viewer {
  position: fixed;
  inset: 0;
  width: 100vw;
  max-width: none;
  height: 100dvh;
  max-height: none;
  margin: 0;
  padding: 0;
  border: 0;
  background: rgb(7 20 15 / 94%);
  color: white;
  overflow: hidden;
}

.product-viewer::backdrop {
  background: rgb(7 20 15 / 94%);
}

.viewer-stage {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  touch-action: none;
  user-select: none;
  cursor: default;
}

.viewer-stage.zoomed { cursor: grab; }
.viewer-stage.zoomed.dragging { cursor: grabbing; }

.viewer-image {
  display: block;
  width: auto;
  height: auto;
  max-width: calc(100vw - 32px);
  max-height: calc(100dvh - 128px);
  object-fit: contain;
  transform-origin: center center;
  will-change: transform;
  -webkit-user-drag: none;
}

.viewer-failed {
  padding: 20px;
  text-align: center;
}

.product-viewer button {
  display: grid;
  place-items: center;
  border: 1px solid rgb(255 255 255 / 28%);
  border-radius: 50%;
  background: rgb(15 23 42 / 62%);
  color: white;
  font: inherit;
  cursor: pointer;
}

.product-viewer button:hover,
.product-viewer button:focus-visible {
  background: rgb(15 23 42 / 88%);
}

.product-viewer button:focus-visible {
  outline: 2px solid white;
  outline-offset: 2px;
}

.viewer-close {
  position: absolute;
  top: max(12px, env(safe-area-inset-top));
  right: 12px;
  z-index: 2;
  width: 44px;
  height: 44px;
  font-size: 28px;
  line-height: 1;
}

.viewer-nav {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  z-index: 2;
  width: 44px;
  height: 44px;
}

.viewer-prev { left: 12px; }
.viewer-next { right: 12px; }

.viewer-counter {
  position: absolute;
  left: 50%;
  bottom: 76px;
  transform: translateX(-50%);
  z-index: 2;
  color: rgb(255 255 255 / 78%);
  font-size: var(--text-sm);
  letter-spacing: 0.08em;
}

.viewer-controls {
  position: absolute;
  left: 50%;
  bottom: max(16px, env(safe-area-inset-bottom));
  transform: translateX(-50%);
  z-index: 2;
  display: flex;
  align-items: center;
  gap: 8px;
}

.viewer-zoom-out,
.viewer-zoom-in {
  width: 44px;
  height: 44px;
  font-size: 24px;
}

.viewer-reset {
  min-width: 64px;
  height: 44px;
  padding-inline: 12px;
  border-radius: 22px;
  font-size: 13px;
}

@media (max-width: 600px) {
  .viewer-image {
    max-width: calc(100vw - 16px);
    max-height: calc(100dvh - 140px);
  }
}
</style>
