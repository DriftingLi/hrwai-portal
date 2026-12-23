import { expect, it } from 'vitest'
import { homeCovers } from '../homeCatalog'
import type { PortalProduct } from '../../../api/portalProducts'

it('selects preferred models and first usable descendant photos without returning full products', () => {
  expect(homeCovers([
    { id: 'prd-000348', category: 'tandem-rollers', image: '/other-roller.webp' },
    { id: 'prd-000347', category: 'single-drum-rollers', image: '/preferred-roller.webp' },
    { category: 'mall-c10', image: ' ' },
    { category: 'mall-c10', image: '', images: ['/forklift.webp'] },
    { category: 'large-forklifts', image: '/later.webp' },
    { category: 'excavators', image: '/live.webp' }
  ] as PortalProduct[])).toEqual({
    'large-forklifts': '/forklift.webp',
    'road-rollers': '/preferred-roller.webp',
    excavators: '/live.webp'
  })
})
