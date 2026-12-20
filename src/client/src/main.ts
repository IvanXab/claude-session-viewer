import { createApp } from 'vue'
import '@fontsource-variable/inter'
import 'vue-sonner/style.css'
import App from '@/App.vue'
import { initTheme } from '@/composables/useTheme'
import '@/styles.css'

initTheme()
createApp(App).mount('#app')
