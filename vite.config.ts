import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

/** GitHub project site: https://nguyenvinhtieng.github.io/l9-info/ */
const pagesRepo = process.env.GITHUB_REPOSITORY?.split("/")[1] ?? "l9-info";

export default defineConfig(({ mode }) => ({
  base: mode === "production" ? `/${pagesRepo}/` : "/",
  plugins: [react(), tailwindcss()],
}));