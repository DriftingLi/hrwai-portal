// 站点链接构造器：绑定 runtimeConfig.public 的站点地址与功能服务域根。
import { buildServiceUrl, buildSiteUrl } from '~/utils/siteUrl'

export function useSiteLinks() {
  const config = useRuntimeConfig()
  const siteBase = config.public.siteUrl as string
  const trainingBase = config.public.trainingBase as string

  return {
    /** 训练/讲师等易道侧功能入口 */
    training: (path = '/') => buildServiceUrl(trainingBase, path),
    ai: (path = '/') => buildServiceUrl(config.public.aiBase as string, path),
    /** 站点自身链接（canonical / OG / 内部跳转） */
    site: (path = '/') => buildSiteUrl(path, siteBase)
  }
}
