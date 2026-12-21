export const profile = {
  role: '前端开发者',
  roleEnglish: 'Frontend Dev',
  stack: ['Vue', 'Nuxt', 'React', 'Python'],
  skills: ['脚本编写', '网站开发'],
  interests: ['拍摄', '剪辑', '阅读', '羽毛球'],
} as const

const name = 'Hubery Yang'
export const userInfo = {
  name,
  desc: `👋 Hi, 我是 "${name}"`,
  post: `👨‍💻 ${profile.role} | ${profile.stack.join(' & ')}`,
  hobby: `🚀 ${profile.skills.join(', ')}`,
  script: `💓 ${profile.interests.join(' | ')}`,
  mail: '18830279823@163.com',
  phone: '17274892516',
}

export const contacts = [
  { type: 'mail', label: '邮箱', icon: '📧' },
  { type: 'phone', label: '电话', icon: '📱' },
] as const

export const socialLinks = [
  {
    title: 'GitHub',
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
    title: '哔哩哔哩',
    icon: 3,
    size: 16,
    url: 'https://space.bilibili.com/278851804',
  },
  {
    title: 'YouTube',
    icon: 4,
    size: 18,
    url: 'https://www.youtube.com/@HuberyYang',
  },
] as const

export const siteLinks = [
  { title: '博客', icon: 'blog', url: 'https://blog.huberyyang.site/' },
  { title: '前端森林', icon: 'forest', url: 'https://forest.huberyyang.site/' },
  { title: 'AI 周刊', icon: 'ai-weekly', url: 'https://ai.huberyyang.site/' },
  { title: '书架', icon: 'bookshelf', url: 'https://books.huberyyang.site/' },
  { title: 'Flex 演示', icon: 'flex', url: 'https://huberyyang-space.github.io/todo-flex/' },
  { title: '健身管理', icon: 'fitness', url: 'https://fitness.huberyyang.site/' },
  { title: 'JS 判等', icon: 'equals', url: 'https://jsequals.huberyyang.site/' },
] as const

export const versions = {
  html: 'https://html.huberyyang.site/',
  react: 'https://react.huberyyang.site/',
  vue3: 'https://vue3.huberyyang.site/',
} as const
