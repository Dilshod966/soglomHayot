import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Capacitor / Android WebView uchun relative base zarur (file:// dan yuklanadi)
export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
  },
})
