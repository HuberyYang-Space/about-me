import assert from 'node:assert/strict'
import { test } from 'node:test'
import { contacts, socialLinks, userInfo, versions } from '../../packages/profile/src/index.ts'

test('三个版本、两种联系方式和四个独立社交入口', () => {
  assert.equal(new Set(Object.values(versions)).size, 3)
  assert.equal(new Set(socialLinks.map(item => item.url)).size, 4)
  assert.equal(contacts.length, 2)
  for (const { type } of contacts)
    assert(userInfo[type].length > 0)
})
