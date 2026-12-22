import react from "@astrojs/react";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "astro/config";

export default defineConfig({
  output: "static",
  site: "https://rebecamurillo.github.io",
  base: "/enlace-city-sim",
  integrations: [react()],
  vite: {
    plugins: [tailwindcss()],
  },
});
