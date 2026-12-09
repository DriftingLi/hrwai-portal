<template>
  <header class="portal-header">
    <a class="skip-link" href="#main-content">{{ navCopy.skip }}</a>
    <div class="portal-shell header-inner">
      <NuxtLink :to="homePath" class="header-brand">
        <img :src="portalLogo" alt="" width="38" height="38" />
        <span>{{ identity.brand }}</span>
      </NuxtLink>

      <nav class="header-nav" :aria-label="navCopy.main">
        <NuxtLink :to="homePath" :class="{ active: !onContact && onHome }" :aria-current-value="pageCurrent">
          {{ navCopy.home }}
        </NuxtLink>
        <NuxtLink :to="catalogPath" :class="{ active: !onContact && onProducts }" :aria-current-value="pageCurrent">
          {{ identity.products }}
        </NuxtLink>
        <NuxtLink :to="archivePath" :class="{ active: !onContact && onNews }" :aria-current-value="pageCurrent">
          {{ navCopy.news }}
        </NuxtLink>
        <NuxtLink
          :to="{ path: route.path, query: route.query, hash: '#footer' }"
          :class="{ active: onContact }"
          :aria-current-value="onContact ? 'location' : 'false'"
        >
          {{ identity.contact }}
        </NuxtLink>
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
import { languageSwitchPath, localeCookie, localeMetadata, portalLocales, type PortalLocale } from '~/utils/portalLocale'

const route = useRoute()
const { archivePath, catalogPath, homePath, identity, locale } = usePortalLocale()
const navLabels = {
  zh: { skip: '跳至主要内容', main: '主导航', language: '站点语言', home: '首页', news: '内容精选' },
  en: { skip: 'Skip to content', main: 'Main navigation', language: 'Site language', home: 'Home', news: 'News' },
  ru: { skip: 'К основному содержанию', main: 'Основная навигация', language: 'Язык сайта', home: 'Главная', news: 'Новости' }
}
const navCopy = computed(() => navLabels[locale.value])
const preference = useCookie<PortalLocale | null>(localeCookie, {
  path: '/',
  sameSite: 'lax',
  secure: useRequestURL().protocol === 'https:',
  maxAge: 60 * 60 * 24 * 365
})

// URL fragments are only available in the browser.
const mounted = ref(false)
onMounted(() => { mounted.value = true })

const onContact = computed(() => mounted.value && route.hash === '#footer')
const pageCurrent = computed(() => onContact.value ? 'false' : 'page')
const onHome = computed(() => route.path.replace(/\/$/, '') === homePath.value)
const onProducts = computed(() => route.path === catalogPath.value || route.path.startsWith(catalogPath.value + '/'))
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
  box-shadow: inset 0 3px 0 var(--color-primary-600), 0 3px 12px rgb(36 37 35 / 9%);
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
  font-size: 14px;
  font-weight: 600;
}

.header-nav {
  gap: clamp(4px, 1vw, 14px);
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
  min-height: 44px;
  padding: 3px clamp(8px, 1.2vw, 16px) 0;
  border-bottom: 3px solid transparent;
  border-radius: 5px 5px 0 0;
  line-height: 1.3;
  text-align: center;
}

.header-nav a:hover {
  background: var(--surface-card-alt);
  color: var(--color-primary-700);
}

.header-nav a.active {
  border-bottom-color: var(--color-primary-600);
  background: var(--color-primary-50);
  color: var(--color-primary-800);
  font-weight: 700;
}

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
    display: grid;
    grid-template-columns: auto minmax(0, max-content) repeat(2, minmax(0, max-content));
    margin-top: 4px;
    justify-content: start;
  }

  .header-nav a {
    justify-content: center;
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

  .header-nav {
    grid-template-columns: repeat(4, minmax(0, 1fr));
    font-size: 13px;
  }

  .header-nav a {
    padding-inline: 2px;
    overflow-wrap: anywhere;
  }
}
</style>
