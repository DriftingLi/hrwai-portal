import { featuredCategoryKeys } from '../content/featured'
import { productCatalogCategories, productCategoryDescendants } from '../catalog/taxonomy'
import { archivePaths, buybackPaths, homePaths, portalLocales, productCatalogPaths, productCategoryPath, productNodePath } from '../i18n/locale'

export interface SitemapUrl {
  loc: string
  lastmod?: string
}

export const STATIC_URLS: SitemapUrl[] = [
  { loc: homePaths.zh },
  { loc: homePaths.en },
  { loc: homePaths.ru },
  ...portalLocales.map(locale => ({ loc: buybackPaths[locale] })),
  { loc: archivePaths.zh },
  { loc: archivePaths.en },
  { loc: archivePaths.ru },
  ...featuredCategoryKeys.map((key) => ({ loc: archivePaths.zh + '/' + key })),
  ...portalLocales.flatMap((locale) => [...new Set([
    productCatalogPaths[locale],
    ...productCatalogCategories.map(category => productCategoryPath(locale, category.key)),
    ...productCatalogCategories.flatMap(primary =>
      productCategoryDescendants(primary.key).map(node => productNodePath(locale, primary.key, node.key))
    )
  ])].map((loc) => ({ loc })))
]
