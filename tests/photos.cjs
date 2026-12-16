// Проверяем все кадры галереи без доступа к отдельным JPEG на сайте.
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const path = require('node:path')

;(async () => {
  const browser = await chromium.launch()
  try {
    const page = await browser.newPage()
    const base = 'https://example.test/coal-and-roses/'
    await page.route(base + '**', async route => {
      const file = new URL(route.request().url()).pathname.slice('/coal-and-roses/'.length)
      if (file.endsWith('.jpg')) return route.abort()
      await route.fulfill({ path: path.join(__dirname, '..', file || 'index.html') })
    })
    await page.goto(base)
    await page.click('#menu-play')
    await page.click('#skip')
    const photos = await page.evaluate(async () => {
      const seen = new Set()
      for (let id = 0; id < places.length; id++) {
        story(id)
        await $('snapshot').firstElementChild.decode()
        $('snapshot').click()
        for (let i = 0; i < 3; i++) {
          const img = panel.querySelector('.photo')
          await img.decode()
          if (!img.naturalWidth || !img.offsetHeight) throw Error(img.alt)
          seen.add(img.src)
          panel.querySelector('.next').click()
          for (let frame = 0; frame < 60 && panel.querySelector('.photo') === img; frame++) {
            await new Promise(resolve => requestAnimationFrame(resolve))
          }
        }
        panel.close()
      }
      return seen.size
    })
    assert.equal(photos, 36)
  } finally {
    await browser.close()
  }
})()
