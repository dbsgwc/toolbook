import { defineConfig } from 'vitepress'

const base = process.env.VITEPRESS_BASE || '/'

export default defineConfig({
  base,
  title: 'ToolBook',
  description: '命令速查小册 · PM2 / Docker / Nginx / NVM / Git / PNPM / Flutter 等常用工具命令与实践',
  lang: 'zh-CN',
  lastUpdated: true,
  themeConfig: {
    siteTitle: 'ToolBook',
    nav: [
      { text: '首页', link: '/' },
      { text: '技术选型', link: '/guide/stack' },
      {
        text: '工具箱',
        items: [
          { text: 'PM2', link: '/tools/pm2' },
          { text: 'Docker', link: '/tools/docker' },
          { text: 'Nginx', link: '/tools/nginx' },
          { text: 'NVM', link: '/tools/nvm' },
          { text: 'Git', link: '/tools/git' },
          { text: 'PNPM', link: '/tools/pnpm' },
          { text: 'Flutter', link: '/tools/flutter' },
          { text: '密码生成', link: '/tools/password' }
        ]
      }
    ],
    sidebar: {
      '/tools/': [
        {
          text: '环境与包管理',
          items: [
            { text: 'NVM', link: '/tools/nvm' },
            { text: 'PNPM', link: '/tools/pnpm' }
          ]
        },
        {
          text: '部署与运维',
          items: [
            { text: 'PM2', link: '/tools/pm2' },
            { text: 'Docker', link: '/tools/docker' },
            { text: 'Nginx', link: '/tools/nginx' }
          ]
        },
        {
          text: '开发工具',
          items: [
            { text: 'Git', link: '/tools/git' },
            { text: 'Flutter', link: '/tools/flutter' }
          ]
        },
        {
          text: '实用小工具',
          items: [
            { text: '密码生成', link: '/tools/password' }
          ]
        }
      ],
      '/': [
        {
          text: '开始',
          items: [
            { text: '简介', link: '/' },
            { text: '技术选型', link: '/guide/stack' }
          ]
        }
      ]
    },
    search: {
      provider: 'local',
      options: {
        translations: {
          button: {
            buttonText: '搜索文档',
            buttonAriaLabel: '搜索文档'
          },
          modal: {
            noResultsText: '无法找到相关结果',
            resetButtonTitle: '清除查询条件',
            footer: {
              selectText: '选择',
              navigateText: '切换',
              closeText: '关闭'
            }
          }
        }
      }
    },
    outline: {
      level: 'deep',
      label: '页面导航'
    },
    docFooter: {
      prev: '上一页',
      next: '下一页'
    },
    lastUpdated: {
      text: '最后更新于'
    },
    returnToTopLabel: '回到顶部',
    sidebarMenuLabel: '菜单',
    darkModeSwitchLabel: '主题',
    lightModeSwitchTitle: '切换到浅色模式',
    darkModeSwitchTitle: '切换到深色模式',
    footer: {
      message: 'Released under MIT License',
      copyright: '© 2025-present ToolBook'
    },
    editLink: {
      pattern: 'https://github.com/dbsgwc/toolbook/edit/main/docs/:path',
      text: '在 GitHub 上编辑此页'
    },
    socialLinks: [
      { icon: 'github', link: 'https://github.com/dbsgwc/toolbook' }
    ]
  },
  head: [
    ['meta', { name: 'theme-color', content: '#0ea5e9' }],
    ['link', { rel: 'icon', href: '/favicon.ico' }]
  ]
})


