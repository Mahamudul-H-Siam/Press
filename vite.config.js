import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// demo: সার্ভার ছাড়া, সব নমুনা ডেটা ব্রাউজারে। বাকি সব বিল্ড ডাটাবেজের API থেকে পড়ে।
// আসল বিল্ডে নমুনা ডেটার ফাইল ঢোকেই না, কারণ এখানে শুধু একটা স্টোর বাছা হয়।
const isDemo = (mode) => mode === 'demo' || mode === 'preview-file'

export default defineConfig(({ mode }) => ({
  plugins: [
    react(),
    tailwindcss(),
  ],
  define: { __DEMO__: JSON.stringify(isDemo(mode)) },
  resolve: {
    alias: { '#provider': fileURLToPath(new URL(`./src/store/${isDemo(mode) ? 'DemoStore' : 'ApiStore'}.jsx`, import.meta.url)) },
  },
}))
