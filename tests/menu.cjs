const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const { pathToFileURL } = require('node:url')

;(async () => {
  const browser = await chromium.launch()
  try {
    const url = pathToFileURL(process.argv[2] || 'index.html').href
    for (const [width, height] of [[1366,768], [390,844], [320,568], [667,375], [821,660]]) {
      const page = await browser.newPage({ offline: true, viewport: {width,height}, hasTouch: width < 820 })
      page.setDefaultTimeout(6000)
      const errors = []
      page.on('pageerror', e => errors.push(e.message))
      const press = id => width < 820 ? page.tap('#'+id) : page.click('#'+id)
      await page.goto(url)
      await press('menu-about')
      assert.equal(await page.locator('#menu-info').isVisible(), true)
      assert.ok(await page.evaluate(() => {
        const r = $('menu-info').getBoundingClientRect()
        return r.top >= 0 && r.bottom <= innerHeight && $('menu-about').ariaExpanded === 'true'
      }))
      await press('menu-about')
      assert.equal(await page.locator('#menu-info').isVisible(), false)
      if (await page.locator('#menu-rosa-button').isVisible()) {
        const phrases = new Set()
        for (let i=0; i<5; i++) {
          await press('menu-rosa-button')
          phrases.add(await page.locator('#rosa-greeting').textContent())
        }
        assert.equal(phrases.size,5)
      }
      for (const active of [false,true,false]) {
        await press('menu-music')
        assert.equal(await page.evaluate(()=>music),active)
        await press('menu-sfx')
        assert.equal(await page.evaluate(()=>effectsEnabled),active)
        for (const id of ['menu-sfx','menu-music','sfx','sound'])
          assert.equal(await page.locator('#'+id).getAttribute('aria-pressed'),String(active))
      }
      if (await page.evaluate(()=>document.fullscreenEnabled)) {
        for (const active of [true,false]) {
          await press('fullscreen-toggle')
          await page.waitForFunction(on=>Boolean(document.fullscreenElement)===on &&
            $('fullscreen-toggle').ariaPressed===String(on),active)
        }
      } else assert.ok(await page.isDisabled('#fullscreen-toggle'))
      assert.ok(await page.evaluate(()=>!gameStarted && money===0 && paused))
      assert.ok(await page.locator('.ambient-leaf').count())
      await press('menu-city-sound')
      assert.equal(await page.locator('#city-sound').getAttribute('aria-pressed'),'true')
      await press('menu-play')
      await page.waitForSelector('#main-menu',{state:'detached'})
      assert.ok(await page.evaluate(()=>gameStarted && !paused && step==='dig' && !music && !effectsEnabled))
      await press('dig')
      assert.equal(await page.evaluate(()=>money),1)
      await press('skip')
      assert.ok(await page.evaluate(()=>step==='free' && !music && !effectsEnabled))
      assert.equal(await page.locator('.ambient-leaf').count(),0)
      assert.ok(await page.evaluate(()=>citySize===0 && cityLoop && !effectsEnabled && !music))
      await press('city-sound')
      assert.ok(await page.evaluate(()=>citySize===-1 && !cityLoop && !effectsEnabled && !music))
      await press('sound')
      await press('sfx')
      await page.waitForFunction(()=>music && effectsEnabled && audio.state==='running')
      assert.deepEqual(errors,[])
      console.log(width,height,'Меню и переход в игру проверены')
      await page.close()
    }
  } finally { await browser.close() }
})()
