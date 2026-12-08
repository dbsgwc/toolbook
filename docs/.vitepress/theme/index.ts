import DefaultTheme from 'vitepress/theme'
import type { Theme } from 'vitepress'
import { h } from 'vue'
import './custom.css'
import RecentList from './recent-list.vue'

const theme: Theme = {
  extends: DefaultTheme,
  Layout() {
    return h(DefaultTheme.Layout, null, {
      'layout-bottom': () =>
        h('div', { class: 'friend-links' }, [
          h('span', { class: 'friend-label' }, '友情链接：'),
          h(
            'a',
            {
              href: 'https://cv.wat.ink/',
              target: '_blank',
              rel: 'noopener noreferrer'
            },
            'CV'
          )
        ])
    })
  },
  enhanceApp(ctx) {
    DefaultTheme.enhanceApp?.(ctx)
    ctx.app.component('RecentList', RecentList)
  }
}

export default theme
