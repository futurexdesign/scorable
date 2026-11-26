import { createApp, type Component } from 'vue'
import { createPinia } from 'pinia'
import 'vuetify/styles'
import '@mdi/font/css/materialdesignicons.css'
import { createVuetify } from 'vuetify'
import './styles/app.css'
import App from './App.vue'

// Dev-only fixture pages used while building components in isolation:
//   #/dev/board  -> src/dev/BoardFixture.vue
//   #/dev/panels -> src/dev/PanelsFixture.vue
const fixtures: Record<string, () => Promise<{ default: Component }>> = {
  '#/dev/board': () => import('./dev/BoardFixture.vue'),
  '#/dev/panels': () => import('./dev/PanelsFixture.vue'),
}

async function boot() {
  const loader = import.meta.env.DEV ? fixtures[location.hash] : undefined
  const root = loader ? (await loader()).default : App
  const vuetify = createVuetify({
    theme: {
      defaultTheme: 'light',
      themes: {
        light: {
          colors: {
            primary: '#2f4a3c',
            secondary: '#b79d5e',
            background: '#f6f1e4',
            surface: '#fffaf0',
          },
        },
      },
    },
  })
  createApp(root).use(createPinia()).use(vuetify).mount('#app')
}

boot()
