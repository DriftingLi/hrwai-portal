import { usePortalLocale } from './usePortalLocale'
import { newsCopyWithLocale } from '../src/i18n/copy'

export function useNewsCopy() {
  const { locale } = usePortalLocale()
  return computed(() => newsCopyWithLocale(locale.value))
}
