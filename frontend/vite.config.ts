import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// As chamadas a /api são repassadas para a API Spring, então não há CORS no navegador.
// Para usar outro endereço: API_URL=http://servidor:8080 npm run dev
const proxy = { '/api': { target: process.env.API_URL ?? 'http://localhost:8080' } }

export default defineConfig({
  plugins: [react()],
  server: { port: 5173, proxy },
  preview: { port: 4173, proxy },
})
