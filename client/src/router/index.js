import { createRouter, createWebHashHistory } from 'vue-router'
import HomeView from '../views/HomeView.vue'
import NoteView from '../views/NoteView.vue'

const routes = [
  { path: '/', name: 'home', component: HomeView },
  { path: '/note/:key', name: 'note', component: NoteView },
]

const router = createRouter({
  history: createWebHashHistory(),
  routes,
})

export default router
