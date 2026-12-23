import { usePortalProducts } from '~/api/portalProducts'

interface HomeCatalog {
  counts: Record<string, number> | null
  covers: Record<string, string>
}

// 两个首页区块共用一次请求。静态模式仍直接从本地清单渲染。
export function useHomeCatalog() {
  const live = useRuntimeConfig().public.productCatalog
  const catalog = usePortalProducts()
  return useAsyncData<HomeCatalog>(live ? 'home-live' : 'home-static', async () => {
    if (live) return $fetch<HomeCatalog>('/__portal__/home-catalog', { retry: 0 })
    return { counts: await catalog.counts(), covers: {} }
  }, { server: !live, lazy: !!live, dedupe: 'defer' })
}
