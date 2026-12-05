import { resolve } from "node:path";
import { defineConfig } from "vite";

export default defineConfig({
  appType: "mpa",

  // Pages to include when building the site.
  input: {
    home: resolve(import.meta.dirname, "index.html"),
    pokedex: resolve(import.meta.dirname, "pages/pokedex.html"),
    cards: resolve(import.meta.dirname, "pages/cards.html"),
  },
});
