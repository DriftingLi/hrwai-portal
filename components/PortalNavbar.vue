<template>
  <header class="portal-header">
    <a class="skip-link" href="#main-content">{{ navCopy.skip }}</a>
    <div class="portal-shell header-inner">
      <NuxtLink :to="homePath" class="header-brand">
        <img :src="portalLogo" alt="" width="38" height="38" />
        <span>{{ identity.brand }}</span>
      </NuxtLink>

      <nav class="header-nav" :aria-label="navCopy.main">
        <NuxtLink :to="{ path: homePath, hash: '#products' }" :class="{ active: onProducts }">
          {{ identity.products }}
        </NuxtLink>
        <NuxtLink :to="archivePath" :class="{ active: onNews }">
          {{ locale === 'ru' ? 'Новости' : identity.featured }}
        </NuxtLink>
        <a href="#footer">{{ identity.contact }}</a>
      </nav>

      <nav class="language-nav" :aria-label="navCopy.language">
        <template v-for="key in portalLocales" :key="key">
          <span v-if="locale === key" aria-current="true" :lang="localeMetadata[key].language">
            {{ localeMetadata[key].switchLabel }}
          </span>
          <NuxtLink
            v-else
            :to="languageSwitchPath(key, route.path, route.hash, route.query.category)"
            :lang="localeMetadata[key].language"
            :hreflang="localeMetadata[key].language"
            :aria-label="localeMetadata[key].name"
            @click="selectLanguage(key)"
          >{{ localeMetadata[key].switchLabel }}</NuxtLink>
        </template>
      </nav>
    </div>
  </header>
</template>

<script setup lang="ts">
import { portalLogo } from '~/config/portalBrand'
import { usePortalLocale } from '~/composables/usePortalLocale'
import { languageSwitchPath, localeCookie, localeMetadata, portalLocales, productCategoryFromPath, productGroupFromPath, type PortalLocale } from '~/utils/portalLocale'

const route = useRoute()
const { archivePath, homePath, identity, locale } = usePortalLocale()
const navLabels = {
  zh: { skip: '跳至主要内容', main: '主导航', language: '站点语言' },
  en: { skip: 'Skip to content', main: 'Main navigation', language: 'Site language' },
  ru: { skip: 'К основному содержанию', main: 'Основная навигация', language: 'Язык сайта' }
}
const navCopy = computed(() => navLabels[locale.value])
const preference = useCookie<PortalLocale | null>(localeCookie, {
  path: '/',
  sameSite: 'lax',
  secure: useRequestURL().protocol === 'https:',
  maxAge: 60 * 60 * 24 * 365
})

const onProducts = computed(() => Boolean(productCategoryFromPath(route.path) || productGroupFromPath(route.path)) ||
  (route.path === homePath.value && route.hash === '#products'))
const onNews = computed(() =>
  route.path === archivePath.value ||
  route.path.startsWith(archivePath.value + '/') ||
  route.path.startsWith(locale.value === 'zh' ? '/content/' : homePath.value + '/content/')
)

function selectLanguage(locale: PortalLocale) {
  preference.value = locale
}
</script>

<style scoped>
.portal-header {
  position: sticky;
  top: 0;
  z-index: var(--z-sticky);
  border-bottom: 1px solid var(--color-border);
  background: var(--color-bg-card);
}

.header-inner {
  min-height: var(--header-height);
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
  align-items: center;
  gap: 24px;
}

.header-brand {
  display: flex;
  align-items: center;
  gap: 10px;
  width: fit-content;
  font-size: 15px;
  font-weight: 700;
  line-height: 1.25;
}

.header-brand img {
  flex: 0 0 38px;
  object-fit: contain;
}

.header-brand span {
  overflow-wrap: anywhere;
}

.header-nav,
.language-nav {
  display: flex;
  align-items: center;
  gap: clamp(14px, 3vw, 38px);
  font-size: 14px;
  font-weight: 600;
}

.language-nav {
  justify-self: end;
  gap: 0;
  border: 1px solid var(--color-border);
}

.language-nav > * {
  min-width: 43px;
  min-height: 40px;
  display: grid;
  place-items: center;
  padding: 0 7px;
}

.language-nav [aria-current] {
  background: var(--color-text-primary);
  color: white;
}

.header-nav a {
  display: inline-flex;
  align-items: center;
  min-height: 42px;
  white-space: nowrap;
}

.header-nav a.active,
.header-nav a:hover,
.language-nav a:hover {
  color: var(--color-primary-700);
}

.skip-link {
  position: absolute;
  z-index: 1;
  top: 8px;
  left: 12px;
  padding: 10px 16px;
  background: var(--color-text-primary);
  color: white;
  transform: translateY(-150%);
}

.skip-link:focus {
  transform: translateY(0);
}

@media (max-width: 900px) {
  .header-inner {
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 0 16px;
    padding-top: 10px;
  }

  .header-nav {
    grid-row: 2;
    grid-column: 1 / -1;
    gap: clamp(16px, 6vw, 32px);
  }
}

@media (max-width: 420px) {
  .header-inner {
    column-gap: 8px;
  }

  .header-brand {
    gap: 6px;
    font-size: 14px;
  }

  .header-brand img {
    flex-basis: 32px;
    width: 32px;
    height: 32px;
  }

  .language-nav > * {
    min-width: 32px;
    padding-inline: 4px;
  }
}
</style>
