import path from 'node:path';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite';
import tailwindcss from "@tailwindcss/vite";

const configDirectory = path.dirname(fileURLToPath(import.meta.url));

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const envDirectory = path.resolve(configDirectory, "..");
  const { VITE_API_URL } = loadEnv(mode, envDirectory, "VITE_");

  return {
    envDir: envDirectory,
    publicDir: "public",
    devtools: {
      // Remove this `apply` property to enable devtools for build as well
      apply: 'serve',
    },
    plugins: [
      react(),
      tailwindcss()
    ],
    server: {
      proxy: {
        "/api": {
          target: VITE_API_URL || "http://localhost:7000",
          changeOrigin: true,
        },
      },
    },
  };
})
