// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { createSSRApp, nextTick } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { expect, it } from 'vitest'
import ProductImageViewer from '../ProductImageViewer.vue'

type Viewer = { open: (images: string[], index?: number) => void }

it('renders no img in initial SSR HTML while current is empty', async () => {
  const html = await renderToString(createSSRApp(ProductImageViewer, { locale: 'zh' }))
  expect(html).not.toContain('<img')
  expect(html).toContain('<dialog')
  expect(html).toContain('aria-label="产品图片查看器"')
})

it('opens images, zooms freely, navigates and closes', async () => {
  const viewer = mount(ProductImageViewer, { props: { locale: 'zh' }, attachTo: document.body })
  try {
    const exposed = viewer.vm as unknown as Viewer
    exposed.open(['/a.jpg', '/b.jpg'], 0)
    await nextTick()
    const dialog = viewer.get<HTMLDialogElement>('dialog')
    expect(dialog.element.open).toBe(true)
    const image = viewer.get('.viewer-image')
    expect(image.attributes('src')).toBe('/a.jpg')
    expect(viewer.find('.viewer-next').exists()).toBe(true)
    await viewer.get('.viewer-zoom-in').trigger('click')
    expect(image.attributes('style')).toContain('scale(1.25)')
    await viewer.get('.viewer-zoom-out').trigger('click')
    expect(image.attributes('style')).toContain('scale(1)')
    await viewer.get('.viewer-zoom-in').trigger('click')
    await viewer.get('.viewer-reset').trigger('click')
    expect(image.attributes('style')).toContain('translate3d(0px, 0px, 0)')
    await viewer.get('.viewer-stage').trigger('wheel', { deltaY: -100, clientX: 100, clientY: 100 })
    expect(image.attributes('style')).not.toContain('scale(1)')
    await viewer.get('.viewer-reset').trigger('click')
    await viewer.get('.viewer-next').trigger('click')
    expect(image.attributes('src')).toBe('/b.jpg')
    expect(viewer.get('.viewer-counter').text()).toBe('2 / 2')
    await viewer.get('.viewer-close').trigger('click')
    expect(dialog.element.open).toBe(false)
  } finally {
    viewer.unmount()
  }
})

it('closes a single image viewer from the backdrop and keyboard', async () => {
  const viewer = mount(ProductImageViewer, { props: { locale: 'en' }, attachTo: document.body })
  try {
    const exposed = viewer.vm as unknown as Viewer
    exposed.open(['/only.jpg'], 0)
    await nextTick()
    const dialog = viewer.get<HTMLDialogElement>('dialog')
    expect(viewer.find('.viewer-next').exists()).toBe(false)
    await viewer.get('.viewer-stage').trigger('pointerdown', { pointerId: 1, pointerType: 'mouse', button: 0, clientX: 5, clientY: 5 })
    await viewer.get('.viewer-stage').trigger('pointerup', { pointerId: 1, pointerType: 'mouse', button: 0, clientX: 5, clientY: 5 })
    expect(dialog.element.open).toBe(false)
    exposed.open(['/only.jpg'], 0)
    await nextTick()
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    expect(dialog.element.open).toBe(false)
  } finally {
    viewer.unmount()
  }
})

it('hides the broken image and shows an error message on load failure', async () => {
  const viewer = mount(ProductImageViewer, { props: { locale: 'zh' }, attachTo: document.body })
  try {
    expect(viewer.find('.viewer-image').exists()).toBe(false)
    const exposed = viewer.vm as unknown as Viewer
    exposed.open(['/broken.jpg'], 0)
    await nextTick()
    const image = viewer.get('.viewer-image')
    expect(image.attributes('src')).toBe('/broken.jpg')
    await image.trigger('error')
    expect((image.element as HTMLImageElement).style.display).toBe('none')
    expect(viewer.get('.viewer-failed').text()).toBe('图片暂时无法加载')
  } finally {
    viewer.unmount()
  }
})
