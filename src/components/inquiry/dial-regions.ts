import { getCountries, getCountryCallingCode, type CountryCode } from 'libphonenumber-js/min'
import type { PortalLocale } from '../../i18n/locale'

export interface DialRegion {
  id: CountryCode
  name: string
  code: string
  keywords: string
}

export function buildDialRegions(locale: PortalLocale): DialRegion[] {
  const names = new Intl.DisplayNames(locale, { type: 'region' })
  const english = new Intl.DisplayNames('en', { type: 'region' })
  return getCountries().map(id => {
    const name = names.of(id) ?? id
    return { id, name, code: getCountryCallingCode(id), keywords: [id, name, english.of(id)].join(' ').toLowerCase() }
  }).sort((left, right) => Number(left.code) - Number(right.code))
}

export function filterDialRegions(regions: DialRegion[], rawQuery: string): DialRegion[] {
  const term = rawQuery.trim().toLowerCase().replace(/^\+/, '')
  if (!term) return regions
  return regions.filter(item => item.code.startsWith(term) || item.keywords.includes(term))
    .sort((left, right) => Number(right.id.toLowerCase() === term) - Number(left.id.toLowerCase() === term))
}
