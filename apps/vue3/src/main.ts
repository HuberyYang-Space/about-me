import { vaporInteropPlugin } from 'vue'
import App from './App.vue'
import { router } from './router'
import './style/glass.css'
import './style/main.css'

const app = createApp(App)
app.use(router).use(vaporInteropPlugin).mount('#app')
