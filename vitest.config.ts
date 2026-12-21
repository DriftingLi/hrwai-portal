import { defineVitestConfig } from '@nuxt/test-utils/config'
import { configDefaults } from 'vitest/config'

export default defineVitestConfig({
  test: {
    environment: 'node',
    include: ['**/__tests__/**/*.spec.ts'],
    // .scratch 是本地临时工作副本（已 gitignore），不能把其中的旧测试当成项目测试运行。
    exclude: [...configDefaults.exclude, '.scratch/**', '.output/**', '.nuxt/**'],
    globals: false,
    hookTimeout: 30000,
    testTimeout: 30000
  }
})
