// @vitest-environment nuxt
import { nextTick } from 'vue'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { expect, it } from 'vitest'
import ProductImageViewer from '~/components/ProductImageViewer.vue'

it('opens images, zooms freely, navigates and closes', async () => {
  const viewer = await mountSuspended(ProductImageViewer, { props: { locale: 'zh' } })
  try {
    const exposed = viewer.vm as unknown as { open: (images: string[], index?: number) => void }
    exposed.open(['/a.jpg', '/b.jpg'], 0)
    await nextTick()
    const dialog = viewer.get('dialog')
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
  const viewer = await mountSuspended(ProductImageViewer, { props: { locale: 'en' } })
  try {
    const exposed = viewer.vm as unknown as { open: (images: string[], index?: number) => void }
    exposed.open(['/only.jpg'], 0)
    await nextTick()
    const dialog = viewer.get('dialog')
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
