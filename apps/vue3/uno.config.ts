import { presetWind3 } from '@unocss/preset-wind3'

import {
  defineConfig,
  presetAttributify,
} from 'unocss'

export default defineConfig({
  shortcuts: [
    ['btn', 'rounded-2 border border-color-transparent px-2 py-1 cursor-pointer transition-duration-250 transition-property-border-color bg-#f9f9f9  color-black hover:border-color-#646cff inline-block'],
    ['vue', 'ml8px px12px py4px rounded-8px bg-#42b883 hover:bg-white color-black hover:color-#116046 text-center relative'],
    ['react', 'ml12px hover:color-#003451 hover:underline cursor-pointer'],
    ['html', 'ml12px hover:color-#631f0e hover:underline cursor-pointer'],

  ],
  presets: [
    presetWind3(),
    presetAttributify(),
  ],
})
