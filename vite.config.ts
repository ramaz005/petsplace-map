import path from 'node:path'
import babel from '@rolldown/plugin-babel'
import tailwindcss from '@tailwindcss/vite'
import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'
import { viteSingleFile } from 'vite-plugin-singlefile'

// mode "demo" собирает всё в один index.html: его можно открыть двойным кликом без сервера
export default defineConfig(({ mode }) => ({
  plugins: [
    react(),
    babel({ presets: [reactCompilerPreset()] }),
    tailwindcss(),
    ...(mode === 'demo' ? [viteSingleFile()] : []),
  ],
  resolve: {
    alias: { '@': path.resolve(import.meta.dirname, 'src') },
  },
  build: {
    outDir: mode === 'demo' ? 'demo' : 'dist',
    // MapLibre сам по себе весит ~1 МБ: это ожидаемо для векторной карты
    chunkSizeWarningLimit: 1400,
  },
  test: {
    environment: 'jsdom',
  },
}))
