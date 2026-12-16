export const userInfo = {
  name: 'Hubery Yang',
  desc: '👋 Hi, 我是 "Hubery Yang"',
  post: '👨‍💻 前端开发者 | Vue & Nuxt & React & Python',
  hobby: '🚀 脚本编写, 网站开发',
  script: '💓 拍摄 | 剪辑 | 阅读 | 羽毛球',
  mail: '18830279823@163.com',
  phone: '17274892516',
}

export const contacts = [
  { type: 'mail', label: '邮箱', icon: '📧' },
  { type: 'phone', label: '电话', icon: '📱' },
] as const

export const socialLinks = [
  {
    title: 'github',
    icon: 1,
    size: 20,
    url: 'https://github.com/Hub-yang',
  },
  {
    title: 'X',
    icon: 2,
    size: 14,
    url: 'https://twitter.com/mochenghualei',
  },
  {
    title: 'bilibili',
    icon: 3,
    size: 16,
    url: 'https://space.bilibili.com/278851804',
  },
  {
    title: 'youtube',
    icon: 4,
    size: 18,
    url: 'https://www.youtube.com/@HuberyYang',
  },
] as const

export const versions = {
  html: 'https://html.huberyyang.site/',
  react: 'https://react.huberyyang.site/',
  vue3: 'https://vue3.huberyyang.site/',
} as const
