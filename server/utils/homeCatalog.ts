import type { PortalProduct } from '../../api/portalProducts'
import { productCatalogCategories, productCategoryTrail } from '../../config/productTaxonomy'

const preferredCovers: Record<string, string> = {
  'road-rollers': 'prd-000347',
  pavers: 'prd-000351',
  'cold-planers': 'prd-000355',
  'mixing-plants': 'prd-000357',
}
const primaryKeys = new Set(productCatalogCategories.map(category => category.key))

export function homeCovers(products: PortalProduct[]) {
  const result: Record<string, string> = {}
  // 指定机型没有上架图片时，按后台顺序使用第一张可用图片。
  for (const item of products) {
    const image = item.image?.trim() || item.images?.find(src => src?.trim())?.trim()
    if (!image) continue
    const primary = productCategoryTrail(item.category).find(node => primaryKeys.has(node.key))
    if (primary && (!result[primary.key] || (item.id && preferredCovers[primary.key] === item.id))) result[primary.key] = image
  }
  return result
}
