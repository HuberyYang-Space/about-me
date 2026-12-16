import { vaporInteropPlugin } from 'vue'
import App from './App.vue'
import { router } from './router'
import '@about-me/styles/index.css'

import './style/main.css'
import 'uno.css'
import '@unocss/reset/tailwind.css'

const app = createApp(App)
app.use(router).use(vaporInteropPlugin).mount('#app')
