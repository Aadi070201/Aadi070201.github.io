/// <reference types="vitest" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base './' makes the build work on GitHub Pages under any repo name
export default defineConfig({
  base: './',
  plugins: [react()],
  // TensorFlow.js is loaded lazily, only when someone uses the skin classifier
  build: { chunkSizeWarningLimit: 2500 },
  test: { environment: 'node' },
})
