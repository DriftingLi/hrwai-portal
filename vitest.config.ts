import { defineVitestConfig } from '@nuxt/test-utils/config'
import { configDefaults } from 'vitest/config'

export default defineVitestConfig({
  test: {
    environment: 'node',
    // 新模块测试（src/**/__tests__）与 Nuxt 旧测试共存，均按此模式收集。
    include: ['**/__tests__/**/*.spec.ts'],
    // .scratch 是本地临时工作副本（已 gitignore），Astro 静态产物 dist/ 不参与测试。
    exclude: [...configDefaults.exclude, '.scratch/**', '.output/**', '.nuxt/**', 'dist/**'],
    globals: false,
    hookTimeout: 30000,
    testTimeout: 30000
  }
})
