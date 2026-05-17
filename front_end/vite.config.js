import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ command, mode }) => {
  // Determine backend URL based on mode
  const isDevelopment = mode === 'development';
  const backendUrl = isDevelopment ? 'http://127.0.0.1:8001' : 'http://127.0.0.1:8001';


  return {
    plugins: [react()],
    
    // Development server configuration
    server: {
      proxy: {
        '/api': {
          target: backendUrl,
          changeOrigin: true,
          rewrite: (path) => path,
          ws: true // Support WebSocket if needed
        },
        '/uploads': {
          target: backendUrl,
          changeOrigin: true,
          rewrite: (path) => path
        }
      },
      host: '0.0.0.0',
      port: 3000,
      strictPort: false,
      cors: true
    },

    // Build configuration
    build: {
      target: 'esnext',
      minify: 'terser',
      sourcemap: isDevelopment,
      outDir: 'dist',
      assetsDir: 'assets',
      reportCompressedSize: true,
      
      // Chunk splitting for optimal loading
      rollupOptions: {
        output: {
          manualChunks: {
            vendor: ['react', 'react-dom', 'react-router-dom'],
            maps: ['@react-google-maps/api'],
            icons: ['lucide-react'],
            utils: ['date-fns', 'lucide-react']
          },
          entryFileNames: 'js/[name]-[hash:8].js',
          chunkFileNames: 'js/[name]-[hash:8].js',
          assetFileNames: 'assets/[name]-[hash:8].[ext]'
        }
      },
      
      // Size limits
      chunkSizeWarningLimit: 1000,
      
      // Terser minification options
      terserOptions: {
        compress: {
          drop_console: !isDevelopment,
          drop_debugger: !isDevelopment
        },
        format: {
          comments: false
        }
      }
    },

    // CSS configuration
    css: {
      postcss: true,
      modules: {
        localsConvention: 'camelCase'
      }
    },

    // Optimization
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-router-dom', 'lucide-react'],
      exclude: ['@vite/legacy-polyfills']
    },

    // Environment variables
    define: {
      __DEV__: isDevelopment,
      __BACKEND_URL__: JSON.stringify(backendUrl)
    }
  };
});
