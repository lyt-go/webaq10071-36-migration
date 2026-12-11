import { createRouter, createWebHistory } from 'vue-router'

import Overview from '@/views/Overview.vue'
import WorkbenchView from '@/views/WorkbenchView.vue'
import ReleaseConsoleView from '@/views/ReleaseConsoleView.vue'
import ReleaseReviewView from '@/views/ReleaseReviewView.vue'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'overview', component: Overview },
    // 版本目录：工作台侧的发布保留 / 回退 / 凭据控制台（静态图册在 /releases/rN/）
    { path: '/releases', name: 'release-console', component: ReleaseConsoleView },
    {
      path: '/releases/review/:releaseId',
      name: 'release-review',
      component: ReleaseReviewView,
      props: true,
    },
    { path: '/:moduleKey', name: 'module', component: WorkbenchView, props: true },
  ],
})

export default router
