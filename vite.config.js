import path from "path";
import react from "@vitejs/plugin-react-swc";
import { defineConfig } from "vite";

export default defineConfig(({ mode }) => ({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  esbuild: {
    // Strip all development console.* outputs and debugger statements in production builds
    drop: mode === "production" ? ["console", "debugger"] : [],
  },
  build: {
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          "vendor-react": ["react", "react-dom", "react-router"],
          "vendor-redux": ["@reduxjs/toolkit", "react-redux"],
          "vendor-clerk": ["@clerk/clerk-react"],
          "vendor-motion": ["framer-motion"],
          "vendor-ui": ["lucide-react", "sonner", "date-fns", "react-day-picker"],
        },
      },
    },
  },
}));
