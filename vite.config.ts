import { svelte } from '@sveltejs/vite-plugin-svelte'
import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

// 打成单个 HTML，双击即可运行，无需服务器
export default defineConfig({
  plugins: [
    svelte({
      // a11y 提示不影响功能，先不阻断构建
      compilerOptions: { warningFilter: (w) => !String(w.code).startsWith('a11y') },
    }),
    viteSingleFile(),
  ],
  build: {
    target: 'es2020',
    assetsInlineLimit: 100 * 1024 * 1024,
    cssCodeSplit: false,
    reportCompressedSize: false,
  },
})
