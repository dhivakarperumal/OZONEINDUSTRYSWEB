import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      "/api": {
        target: "https://ozoneindustrys.com",
        changeOrigin: true,
      },
      "/banners": {
        target: "https://ozoneindustrys.com",
        changeOrigin: true,
      },
      "/videos": {
        target: "https://ozoneindustrys.com",
        changeOrigin: true,
      },
      "/uploads": {
        target: "https://ozoneindustrys.com",
        changeOrigin: true,
      },
    },
  },
});
