import path from 'node:path'
import react from '@vitejs/plugin-react-swc'
import { defineConfig } from 'vite'
import svgr from 'vite-plugin-svgr'
import { homepage, publicDir } from '../../tooling/vite/homepage.ts'

// https://vite.dev/config/
export default defineConfig({
  publicDir,
  resolve: {
    // 共享 SVG 经插件转换后，从当前应用解析框架运行时。
    dedupe: ['react', 'react-dom'],
    alias: {
      '~/': `${path.resolve(import.meta.dirname, 'src')}/`,
    },
  },
  plugins: [
    homepage(),
    react(),
    svgr(),
  ],
})
