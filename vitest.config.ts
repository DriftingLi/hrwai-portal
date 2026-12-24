import { defineConfig, configDefaults } from 'vitest/config'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  // 与 @astrojs/vue 一致：public/ 绝对路径保留为字面 URL，不交给 Vite 重写。
  plugins: [vue({ template: { transformAssetUrls: false } })],
  test: {
    environment: 'node',
    include: ['src/**/__tests__/**/*.spec.ts'],
    // .scratch 是本地临时工作副本（已 gitignore），Astro 静态产物 dist/ 不参与测试。
    exclude: [...configDefaults.exclude, '.scratch/**', 'dist/**'],
    globals: false,
    hookTimeout: 30000,
    testTimeout: 30000
  }
})
