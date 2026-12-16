import assert from 'node:assert/strict'
import { test } from 'node:test'
import { contacts, siteLinks, socialLinks, userInfo, versions } from '../../packages/profile/src/index.ts'

test('三个版本、两种联系方式和四个独立社交入口', () => {
  assert.equal(new Set(Object.values(versions)).size, 3)
  assert.equal(new Set(socialLinks.map(item => item.url)).size, 4)
  assert.equal(contacts.length, 2)
  for (const { type } of contacts)
    assert(userInfo[type].length > 0)
})

test('七个站点的名称、顺序和公开地址', () => {
  assert.deepEqual(siteLinks.map(({ title, url }) => [title, url]), [
    ['博客', 'https://blog.huberyyang.site/'],
    ['前端森林', 'https://forest.huberyyang.site/'],
    ['AI 周刊', 'https://ai.huberyyang.site/'],
    ['书架', 'https://books.huberyyang.site/'],
    ['Flex 演示', 'https://huberyyang-space.github.io/todo-flex/'],
    ['健身管理', 'https://fitness.huberyyang.site/'],
    ['JS 判等', 'https://jsequals.huberyyang.site/'],
  ])
})
