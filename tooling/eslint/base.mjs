export const base = {
  typescript: true,
  // 三端和公共测试均由 Node 内置测试运行器执行。
  test: {
    overrides: {
      'test/no-import-node-test': 'off',
      'test/consistent-test-it': [
        'error',
        { fn: 'test', withinDescribe: 'test' },
      ],
    },
  },
  vue: false,
  react: false,
  formatters: { css: true, html: true, markdown: true },
  ignores: [
    '**/dist/**',
    '**/.superpowers/**',
    '**/pnpm-lock.yaml',
    '**/.docs/archive/**',
  ],
}
