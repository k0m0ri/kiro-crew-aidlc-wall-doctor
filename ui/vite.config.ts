import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Builds the dashboard page as an ES module (ui/dist/index.mjs).
// React and the Kiro Crew SDK are provided by the dashboard host at runtime.
export default defineConfig({
  root: import.meta.dirname,
  plugins: [react()],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    lib: {
      entry: 'src/App.tsx',
      formats: ['es'],
      fileName: () => 'index.mjs',
    },
    rollupOptions: {
      external: ['react', 'react-dom', 'react/jsx-runtime', 'lucide-react', /^@kirocrew\/app-sdk/],
    },
  },
})
