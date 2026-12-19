const assert = require('node:assert/strict')
const test = require('node:test')
const { readFileSync, readdirSync, lstatSync } = require('node:fs')
const path = require('node:path')

test('release files exclude local data and private configuration', () => {
  const root = path.resolve(__dirname, '..')
  function check(dir) {
    for (const name of readdirSync(dir)) {
      if (['node_modules', '.git'].includes(name)) continue
      const file = path.join(dir, name)
      const rel = path.relative(root, file)
      const info = lstatSync(file)
      assert.ok(!info.isSymbolicLink(), rel)
      if (name !== '.env.example') {
        assert.ok(!/^(?:\.env|\.dev\.vars|\.vercel|\.wrangler|\.npmrc|guestbook\.json)|\.(?:pem|key|p12|sqlite|pdf|har|log)$/i.test(name), rel)
      }
      if (info.isDirectory()) check(file)
      else if (/\.(?:html|js|css|json|mjs|cjs|svg)$/i.test(name) && !rel.startsWith('test/')) {
        const text = readFileSync(file, 'utf8')
        assert.ok(!/cloudflareinsights\.com|\.workers\.dev|@gmail\.com|-----BEGIN [A-Z ]*PRIVATE KEY-----/i.test(text), rel)
      }
    }
  }
  check(root)
})

test('drawboard rejects writes when no site origin is configured', async t => {
  const previous = process.env.SITE_ORIGIN
  delete process.env.SITE_ORIGIN
  t.after(() => { if (previous !== undefined) process.env.SITE_ORIGIN = previous })
  const handler = require('../api/drawings.js')
  for (const method of ['POST', 'DELETE']) {
    const res = { setHeader() {}, status(code) { this.code = code; return this }, json() {} }
    await handler({ method, url: '/api/drawings', headers: {'content-type':'application/json'} }, res)
    assert.equal(res.code, 403)
  }
})
