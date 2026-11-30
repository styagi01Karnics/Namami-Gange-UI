import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

/** Vite 8's ProxyServer type does not expose EventEmitter `.on` under tsc. */
type DashboardProxy = {
  on: (
    event: 'proxyRes',
    listener: (
      proxyRes: { headers: Record<string, unknown> },
      req: unknown,
      res: { setHeader: (name: string, value: string) => void },
    ) => void,
  ) => void
}

type BearerProxy = {
  on: (
    event: 'proxyReq',
    listener: (
      proxyReq: { setHeader: (name: string, value: string) => void },
      req: { headers: Record<string, string | string[] | undefined> },
    ) => void,
  ) => void
}

/** Upstreams only accept "Authorization: Bearer"; derive it from the HttpOnly JWT cookie (mirrors nginx.conf). */
function withBearerFromCookie(proxy: BearerProxy) {
  proxy.on('proxyReq', (proxyReq, req) => {
    if (req.headers.authorization) return
    const cookie = String(req.headers.cookie ?? '')
    const match = /(?:^|;\s*)[^=;\s]+="?(eyJ[\w-]+\.[\w-]+\.[\w-]+)/.exec(cookie)
    if (match) proxyReq.setHeader('Authorization', `Bearer ${match[1]}`)
  })
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '')

  return {
    plugins: [react()],
    build: {
      target: 'es2020',
      rolldownOptions: {
        output: {
          // Keep heavy third-party libraries in their own cacheable chunks.
          manualChunks(id: string) {
            if (!id.includes('node_modules')) return undefined
            if (id.includes('/hls.js/')) return 'vendor-hls'
            if (id.includes('/leaflet/') || id.includes('/react-leaflet/')) return 'vendor-leaflet'
            if (id.includes('/recharts/') || id.includes('/d3-') || id.includes('/victory-vendor/')) return 'vendor-charts'
            if (id.includes('/pdfjs-dist/')) return 'vendor-pdf'
            return undefined
          },
        },
      },
    },
    server: {
      proxy: {
        '/cctv-api': {
          target: env.VITE_CCTV_API_BASE_URL || 'http://45.195.229.15:8905',
          changeOrigin: true,
          timeout: 0,
          proxyTimeout: 0,
          rewrite: (path) => path.replace(/^\/cctv-api/, '/api'),
        },
        '/dashboard-api': {
          target: env.VITE_DASHBOARD_API_BASE_URL || 'http://45.195.229.15:8901',
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/dashboard-api/, '/api'),
          // Keep MQTT SSE streams open (no proxy idle timeout / buffering).
          timeout: 0,
          proxyTimeout: 0,
          configure: (proxy) => {
            ; (proxy as unknown as DashboardProxy).on('proxyRes', (proxyRes, _req, res) => {
              const contentType = String(proxyRes.headers['content-type'] ?? '')
              if (contentType.includes('text/event-stream')) {
                res.setHeader('Cache-Control', 'no-cache, no-transform')
                res.setHeader('X-Accel-Buffering', 'no')
              }
            })
          },
        },
        '/stp-cctv': {
          target: env.VITE_STP_CCTV_BASE_URL || 'http://45.195.229.15:18085',
          changeOrigin: true,
        },
        '/stp-data-query-api': {
          target: env.VITE_STP_DATA_QUERY_API_BASE_URL || 'http://45.195.229.15:8901',
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/stp-data-query-api/, '/catalog/stp-data-query/api'),
          configure: withBearerFromCookie,
        },
        '/support-api': {
          target: env.VITE_SUPPORT_TICKET_API_BASE_URL || 'http://45.195.229.15:8901',
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/support-api/, '/catalog/stp-support-ticket/api'),
          configure: withBearerFromCookie,
        },
        '/stp-details-api': {
          target: env.VITE_STP_DETAILS_API_BASE_URL || 'http://45.195.229.15:8907',
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/stp-details-api/, '/api'),
          configure: withBearerFromCookie,
        },
        '/penalty-api': {
          target: env.VITE_PENALTY_API_BASE_URL || 'http://45.195.229.15:8902',
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/penalty-api/, '/api'),
        },
        '/role-api': {
          target: env.VITE_ROLE_API_BASE_URL || 'http://45.195.229.15:8903',
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/role-api/, '/api'),
        },
        '/role-catalog-api': {
          target: env.VITE_ROLE_CATALOG_API_BASE_URL || 'http://45.195.229.15:8901',
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/role-catalog-api/, '/catalog/roles/api'),
          configure: withBearerFromCookie,
        },
        '/user-api': {
          target: env.VITE_USER_API_BASE_URL || 'http://45.195.229.15:8904',
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/user-api/, '/api'),
        },
        '/user-page-api': {
          target: env.VITE_USER_PAGE_API_BASE_URL || 'http://45.195.229.15:8901',
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/user-page-api/, '/catalog/users/api'),
          configure: withBearerFromCookie,
        },
        '/auth-api': {
          target: env.VITE_AUTH_API_BASE_URL || 'http://45.195.229.15:8906',
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/auth-api/, '/api'),
        },
        '/attendance-api': {
          target: env.VITE_ATTENDANCE_API_BASE_URL || 'http://45.195.229.15:8908',
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/attendance-api/, '/api'),
        },
        '/stp-monitoring-api': {
          target: env.VITE_STP_MONITORING_API_BASE_URL || 'http://45.195.229.15:8909',
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/stp-monitoring-api/, '/api'),
        },
        '/activity-log-api': {
          target: env.VITE_ACTIVITY_LOG_API_BASE_URL || 'http://45.195.229.15:8912',
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/activity-log-api/, '/api'),
          configure: withBearerFromCookie,
        },
      },
    },
  }
})
