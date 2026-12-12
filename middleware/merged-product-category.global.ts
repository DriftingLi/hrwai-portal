import { localeForPath, productNodePath } from '~/utils/portalLocale'

// 分类清单 v3 将侧移器并入侧移调距叉，兼容旧目录链接和分类筛选。
export default defineNuxtRouteMiddleware(to => {
  const path = to.path.replace(/^\/(en|ru)(?=\/)/, '').replace(/\/$/, '')
  const oldPath = path === '/products/attachments-accessories/mall-c152' || path === '/products/mall-c152'
  const oldFilter = to.query.category === 'mall-c152' &&
    ['/products', '/products/attachments-accessories', '/products/group/parts-tools'].includes(path)
  if (!oldPath && !oldFilter) return

  const query = { ...to.query }
  delete query.category
  return navigateTo({
    path: productNodePath(localeForPath(to.path), 'attachments-accessories', 'mall-c151'),
    query,
    hash: to.hash
  }, { redirectCode: 301, replace: true })
})
