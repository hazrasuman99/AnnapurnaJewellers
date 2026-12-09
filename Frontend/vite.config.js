import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// The browser only ever talks to this dev server. It forwards API calls and uploaded
// images to the API gateway, so the app works from any device that can reach this port
// (phone/tablet on the same Wi-Fi: http://<this PC's IP>:5173).
const GATEWAY = 'http://localhost:5000'

export default defineConfig({
  plugins: [react()],
  server: {
    host: true, // listen on the local network too, not just localhost
    // Public link via ngrok (`ngrok http 5173`): allow its domains
    allowedHosts: ['.ngrok-free.app', '.ngrok-free.dev', '.ngrok.app', '.ngrok.dev'],
    proxy: {
      '/api': GATEWAY,
      '/images': GATEWAY,
    },
  },
})
