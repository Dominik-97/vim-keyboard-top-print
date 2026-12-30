import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

// Keep the print preview portable, including its fonts and both sets of SVGs.
export default defineConfig({
  plugins: [viteSingleFile()],
  server: {
    fs: { allow: ['.', '../Phosphor', '../Sandstone'] },
  },
})
