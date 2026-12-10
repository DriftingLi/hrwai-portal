import { featuredCategoryKeys } from '~/api/featured'
import { equipmentCategoryKeys } from '~/config/equipment'
import { productCatalogCategories, productCategoryDescendants, productGroups } from '~/config/productTaxonomy'
import { archivePaths, homePaths, portalLocales, productCatalogPaths, productCategoryPath, productGroupPath, productNodePath } from '~/utils/portalLocale'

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
    ...equipmentCategoryKeys.map((key) => ({ loc: productCategoryPath(locale, key) })),
    ...productGroups.map(({ key }) => ({ loc: productGroupPath(locale, key) })),
    ...productCatalogCategories.flatMap(({ key }) =>
      productCategoryDescendants(key).map(node => ({ loc: productNodePath(locale, key, node.key) }))
    )
  ])
]
