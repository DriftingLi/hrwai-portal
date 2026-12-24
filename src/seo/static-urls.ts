import { featuredCategoryKeys } from '../content/featured'
import { equipmentCategoryKeys } from '../catalog/equipment'
import { productCatalogCategories, productCategoryDescendants, productGroups } from '../catalog/taxonomy'
import { archivePaths, homePaths, portalLocales, productCatalogPaths, productCategoryPath, productGroupPath, productNodePath } from '../i18n/locale'

export interface SitemapUrl {
  loc: string
  lastmod?: string
}

export const STATIC_URLS: SitemapUrl[] = [
  { loc: homePaths.zh },
  { loc: homePaths.en },
  { loc: homePaths.ru },
  { loc: archivePaths.zh },
  { loc: archivePaths.en },
  { loc: archivePaths.ru },
  ...featuredCategoryKeys.map((key) => ({ loc: archivePaths.zh + '/' + key })),
  ...portalLocales.flatMap((locale) => [
    { loc: productCatalogPaths[locale] },
    ...[...new Set([...equipmentCategoryKeys, ...productCatalogCategories.map(category => category.key)])]
      .map((key) => ({ loc: productCategoryPath(locale, key) })),
    ...productGroups.map(({ key }) => ({ loc: productGroupPath(locale, key) })),
    ...productCatalogCategories.flatMap(({ key }) =>
      productCategoryDescendants(key).map(node => ({ loc: productNodePath(locale, key, node.key) }))
    )
  ])
]
