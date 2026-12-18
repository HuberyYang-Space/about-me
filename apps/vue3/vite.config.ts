import path from 'node:path'
import Vue from '@vitejs/plugin-vue'
import UnoCSS from 'unocss/vite'
import AutoImport from 'unplugin-auto-import/vite'
import Components from 'unplugin-vue-components/vite'
import { defineConfig } from 'vite'
import viteCompression from 'vite-plugin-compression'
import VueDevTools from 'vite-plugin-vue-devtools'
import svgLoader from 'vite-svg-loader'
import { VueRouterAutoImports } from 'vue-router/unplugin'
import VueRouter from 'vue-router/vite'
import { homepage, publicDir } from '../../tooling/vite/homepage.ts'

export default defineConfig({
  publicDir,
  resolve: {
    // 共享 SVG 经插件转换后，从当前应用解析框架运行时。
    dedupe: ['vue'],
    alias: {
      '~/': `${path.resolve(import.meta.dirname, 'src')}/`,
    },
  },

  plugins: [
    homepage(),
    VueRouter({
      importMode: file => file.endsWith('/src/pages/index.vue')
        ? 'sync'
        : 'async',
    }),
    Vue({
      features: { optionsAPI: false },
    }),
    VueDevTools(),
    svgLoader(),
    AutoImport({
      imports: [
        'vue',
        '@vueuse/core',
        {
          // add any other imports you were relying on
          'vue-router/auto': ['useLink'],
        },
        VueRouterAutoImports,
      ],
      dts: true,
      dirs: [
        './src/composables',
      ],
      vueTemplate: true,
    }),
    Components({
      dts: true,
    }),
    UnoCSS(),
    viteCompression(),
  ],
})
