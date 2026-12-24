// 分类站内路径/封面/占位剪影派生（纯函数，Nuxt 组件与 Astro 页面/islands 共用）。
import type { PortalLocale } from '../i18n/locale'
import { productCategoryPath, productNodePath } from '../i18n/locale'
import { equipmentCategories, equipmentImage, isEquipmentCategory, type EquipmentCategory } from './equipment'
import { productCatalogCategories, productCategoryContains, productCategoryTrail } from './taxonomy'

/** 任意分类的站内路径：一级分类走分类页，其余走深层页。 */
export function productCategoryHref(locale: PortalLocale, key: string) {
  const primary = productCatalogCategories.find(category => productCategoryContains(category.key, key))
  return !primary || primary.key === key
    ? productCategoryPath(locale, key)
    : productNodePath(locale, primary.key, key)
}

/** 分类自带的封面图（仅随站点部署的设备分类有）。 */
export function productCategoryCover(key: string) {
  const cover = isEquipmentCategory(key) ? equipmentCategories[key].cover : null
  return cover ? equipmentImage(cover) : undefined
}

/** 分类树的占位剪影：取 trail 上最近的设备分类祖先。 */
export function productCategorySilhouette(key: string): EquipmentCategory | undefined {
  const match = [...productCategoryTrail(key)].reverse().find(category => isEquipmentCategory(category.key))
  return match?.key as EquipmentCategory | undefined
}
