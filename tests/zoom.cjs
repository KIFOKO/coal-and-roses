const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const { pathToFileURL } = require('node:url')

;(async () => {
  const browser = await chromium.launch()
  try {
    for (const [width, height] of [[1366,768], [390,844]]) {
      const page = await browser.newPage({ viewport: {width,height}, hasTouch:true, offline:true })
      await page.goto(pathToFileURL('index.html').href)
      await page.click('#menu-play')
      await page.click('#skip')
      await page.waitForTimeout(2100)
      const [x,y] = await page.evaluate(() => coords(8))
      const scale = () => page.evaluate(() => world.getBoundingClientRect().width / innerWidth)
      const restored = () => page.waitForFunction(() => world.getBoundingClientRect().width === innerWidth, null, {timeout:2000})
      await page.mouse.move(x-30,y)
      await page.mouse.wheel(0,-120)
      await page.waitForTimeout(210)
      assert.ok(await scale() > 1.2)
      assert.equal(await page.evaluate(() => {
        const [x,y] = coords(8)
        const r = world.getBoundingClientRect()
        return tile({clientX:r.left+x*r.width/world.width, clientY:r.top+y*r.height/world.height})
      }),8)
      await restored()
      const client = await page.context().newCDPSession(page)
      const touch = (type,dx) => client.send('Input.dispatchTouchEvent', {
        type, touchPoints: dx ? [{x:x-dx,y,id:1},{x:x+dx,y,id:2}] : []
      })
      await touch('touchStart',40)
      await page.waitForTimeout(550)
      assert.ok(await scale() > 1.5)
      await touch('touchMove',60)
      await page.waitForTimeout(250)
      assert.ok(await scale() > 2)
      await touch('touchEnd')
      await restored()
      assert.equal(await page.evaluate(() => selected),null)
      await page.touchscreen.tap(x,y)
      assert.equal(await page.evaluate(() => selected),8)
      console.log(width, 'Приближение, возврат и выбор участка проверены')
      await page.close()
    }
  } finally { await browser.close() }
})()
