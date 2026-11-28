import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { handleChatRequest } from './server/chatHandler.ts'

function fantaServerPlugin(): Plugin {
  return {
    name: 'fanta-api-server',
    configureServer(server) {
      server.middlewares.use('/api/chat', (req, res) => {
        handleChatRequest(req, res);
      });
    },
  };
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), fantaServerPlugin()],
  base: '/',
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/three') || id.includes('@react-three')) {
            return 'three-vendor';
          }
          if (id.includes('framer-motion') || id.includes('gsap') || id.includes('lenis')) {
            return 'animation-vendor';
          }
        },
      },
    },
    chunkSizeWarningLimit: 1000,
  },
})
