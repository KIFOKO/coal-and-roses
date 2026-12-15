const { chromium } = require('playwright')
const { pathToFileURL } = require('node:url')
const fs = require('node:fs/promises')
const assert = require('node:assert/strict')
;(async () => {
  const browser = await chromium.launch()
  try {
    const page = await browser.newPage({offline: true})
    await page.goto(pathToFileURL('editor.html').href)
    assert.equal(await page.locator('textarea').count(), await page.evaluate(()=>Object.keys(rosa.lessons).length+Object.keys(rosa.stories).length))
    const value = 'Роза "здесь"\n<привет>'
    await page.locator('textarea').first().fill(value)
    await page.fill('input', 'кованых фигур')
    const story = page.locator('article').filter({hasText:'Парк кованых фигур'})
    await story.locator('textarea').fill(value)
    await story.locator('button').click()
    const [download] = await Promise.all([page.waitForEvent('download'),page.click('nav button')])
    const raw = await fs.readFile(await download.path(), 'utf8')
    const data = JSON.parse(raw.slice('const rosa = '.length))
    assert.equal(data.lessons.dig, value)
    assert.equal(data.stories['Парк кованых фигур'], await page.evaluate(() => rosa.stories['Парк кованых фигур']))
    await page.goto(pathToFileURL('index.html').href)
    assert.deepEqual(Object.keys(data.stories), await page.evaluate(() => places.map(p => p.name)))
    console.log('Реплики, поиск, возврат исходного текста и экспорт проверены')
  } finally {
    await browser.close()
  }
})()
