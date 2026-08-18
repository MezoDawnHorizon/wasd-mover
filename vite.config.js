import { defineConfig } from "vite";
import { resolve } from "path";

// https://vite.dev/config/
export default defineConfig({
  server: {
    // Owlbear Rodeo needs to be able to fetch this dev server while you're
    // testing, so CORS has to explicitly allow it.
    cors: {
      origin: "https://www.owlbear.rodeo",
    },
  },
  build: {
    rollupOptions: {
      input: {
        // The settings / action popover (click the toolbar icon to open it)
        main: resolve(__dirname, "index.html"),
        // The hidden background page: registers the tool + WASD key handling
        background: resolve(__dirname, "background.html"),
        // The small on-screen D-pad, shown only to players who enable it
        controls: resolve(__dirname, "controls.html"),
      },
    },
  },
});
