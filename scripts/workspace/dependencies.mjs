import assert from 'node:assert/strict'

export function validate({ catalog, catalogs = {} }, manifests) {
  const names = new Set(manifests.map(pkg => pkg.name))
  const entries = new Map()
  for (const [group, values] of Object.entries({ '': catalog, ...catalogs })) {
    for (const [name, version] of Object.entries(values)) {
      assert(!entries.has(name), `${name} 重复声明`)
      const pattern = name === 'vue'
        ? /^\d+\.\d+\.\d+(-beta\.\d+)?$/
        : /^\d+\.\d+\.\d+$/
      assert(pattern.test(version), `${name} 需要精确版本`)
      entries.set(name, `catalog:${group}`)
    }
  }
  assert.match(catalog.typescript, /^6\./, 'typescript 必须保持在 6.x')
  for (const pkg of manifests) {
    for (const field of [
      'dependencies',
      'devDependencies',
      'optionalDependencies',
      'peerDependencies',
    ]) {
      for (const [name, spec] of Object.entries(pkg[field] ?? {})) {
        const expected = names.has(name)
          ? 'workspace:*'
          : entries.get(name)
        assert.equal(spec, expected, `${pkg.name} 的 ${name} 应使用 ${expected ?? '已登记的 Catalog'}`)
      }
    }
  }
}
