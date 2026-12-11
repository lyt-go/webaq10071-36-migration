import { fileURLToPath, URL } from 'node:url'
import { defineConfig, type Plugin } from 'vite'
import vue from '@vitejs/plugin-vue'

// 版本目录图册是 public/releases/rN/index.html 形式的静态生产页面。
// Vite 的静态中间件不会为目录 URL 自动补 index.html（会落到 SPA 回退），
// 这里把干净的目录地址（/releases/r1 与 /releases/r1/）重写到显式 index.html，
// dev server 与 vite preview 行为保持一致。
function releaseDirectoryUrls(): Plugin {
  const rewrite = (req: import('node:http').IncomingMessage, res: import('node:http').ServerResponse, next: () => void) => {
    const pathname = (req.url ?? '').split('?')[0]
    const match = /^\/releases\/(r[123])\/?$/.exec(pathname)
    if (match) {
      req.url = `/releases/${match[1]}/index.html${(req.url ?? '').includes('?') ? `?${(req.url ?? '').split('?')[1]}` : ''}`
    }
    next()
  }
  return {
    name: 'release-directory-clean-urls',
    configureServer(server) {
      server.middlewares.use(rewrite)
    },
    configurePreviewServer(server) {
      server.middlewares.use(rewrite)
    },
  }
}

// 各页面从本地数据服务读取记录，入口位于 src/api/local-service.ts。
export default defineConfig({
  plugins: [vue(), releaseDirectoryUrls()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    host: '127.0.0.1',
    port: 5173,
    // 关掉自动打开页面：起服务时只打印地址，不拉起浏览器
    open: false,
    strictPort: false,
  },
  build: {
    outDir: 'dist',
    rollupOptions: { input: { app: 'index.html', desk: 'desk.html' } },
    sourcemap: false,
  },
})
