import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "node:path";

export default defineConfig({
  plugins: [react()],
  optimizeDeps: {
    include: ["@graft/auth-service", "@graft/catalog-service", "@graft/orders-service"]
  },
  build: {
    commonjsOptions: {
      include: [
        /packages/,
        /services/,
        /node_modules/
      ],
      transformMixedEsModules: true
    }
  },
  server: {
    port: 5173,
    fs: {
      allow: [path.resolve(__dirname, "..")]
    }
  }
});
