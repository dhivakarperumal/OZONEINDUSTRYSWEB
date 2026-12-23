import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      "/api": {
        target: "https://ozone.qtechx.com",
        // target: "http://localhost:5000",
        changeOrigin: true,
      },
      "/banners": {
        target: "https://ozone.qtechx.com",
        // target: "http://localhost:5000",
        changeOrigin: true,
      },
      "/videos": {
        target: "https://ozone.qtechx.com",
        // target: "http://localhost:5000",
        changeOrigin: true,
      },
      "/uploads": {
        target: "https://ozone.qtechx.com",
        // target: "http://localhost:5000",
        changeOrigin: true,
      },
    },
  },
});
