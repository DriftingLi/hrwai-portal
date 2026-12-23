export interface BreadcrumbEntry {
  name: string
  item: string
}

export function jsonLdScript(value: Record<string, unknown>) {
  return {
    type: 'application/ld+json' as const,
    textContent: JSON.stringify(value).replaceAll('<', '\\u003c')
  }
}

export function breadcrumbListJsonLd(entries: readonly BreadcrumbEntry[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: entries.map((entry, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: entry.name,
      item: entry.item
    }))
  }
}
