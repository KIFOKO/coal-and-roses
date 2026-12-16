// Ускоренная проверка обоих порядков завершения. Реальный темп проверяет route.cjs.
const {chromium} = require('playwright')
const assert = require('node:assert/strict')
const {pathToFileURL} = require('node:url')
const fs = require('node:fs/promises')
;(async () => {
  const b = await chromium.launch()
  try {
    for (const fullFirst of [true,false]) {
      const p = await b.newPage({offline:true, hasTouch:true, reducedMotion:'reduce',
        viewport:fullFirst ? {width:390,height:844} : {width:1366,height:768}})
      p.setDefaultTimeout(7500)
      const errors = []
      p.on('pageerror', e => errors.push(e.message))
      const ev = fn => p.evaluate(fn)
      const click = s => p.tap(s)
      const close = () => click('#panel .close')
      async function download(short) {
        const [file] = await Promise.all([p.waitForEvent('download'),click('#panel > .green')])
        const buffer = await fs.readFile(await file.path())
        assert.equal(buffer.readUInt32BE(16),1300)
        assert.equal(buffer.readUInt32BE(20),short ? 1084 : (await ev(()=>hearts.size) ? 1366 : 1588))
        assert.equal(file.suggestedFilename(),short ? 'Три встречи в Донецке.png' : 'Мой Донбасс.png')
      }
      await p.goto(pathToFileURL(process.argv[2] || 'index.html').href)
      await click('#menu-play')
      await p.waitForSelector('#intro',{state:'detached'})
      await click('#skip')
      await p.keyboard.press('F3')
      for(let i=0;i<(fullFirst?4:2);i++) await click('#debug')
      await p.keyboard.press('F3')
      const before = await ev(()=>({result, count:found.size, earned:completedStops.size, spent, rate:rate()}))
      assert.equal(before.earned,0)
      assert.equal(await p.locator('#bouquet .ready').count(),3)
      if (fullFirst) {
        await click('#speech .green')
        await download(false)
        await close()
        await click('#speech .close')
      }
      for (const [width,height] of [[320,568],[667,375],[844,390],[821,600],[390,844],[1366,768]]) {
        await p.setViewportSize({width,height})
        const visible = await ev(()=>roseButtons.every(btn=>{
          const r=btn.getBoundingClientRect()
          return btn.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
        }))
        assert.ok(visible, width+'×'+height)
      }
      if (fullFirst) await p.setViewportSize({width:390,height:844})
      await click('#rose-park')
      await click('button:has-text("Позже")')
      await click('#album')
      await click('[data-stop=garden]')
      assert.equal(await p.locator('.history strong').innerText(),'Степи')
      await click('button:has-text("Тайге")')
      await click('button:has-text("Тундре")')
      assert.equal(await ev(()=>completedStops.size),0)
      await click('button:has-text("Степи")')
      await close()
      await click('#album')
      await click('[data-stop=garden]')
      assert.equal(await p.locator('.challenge button').count(),1)
      await click('button:has-text("К альбому")')
      await click('[data-stop=park]')
      assert.equal(await p.locator('.history strong').innerText(),'скамейку')
      await click('.prev')
      await click('.challenge button')
      await click('button:has-text("К альбому")')
      await click('[data-stop=arena]')
      assert.equal(await p.locator('.history strong').innerText(),'пенальти')
      await click('button:has-text("По пенальти")')
      await click('button:has-text("Завершить прогулку")')
      assert.deepEqual(await ev(()=>({result,count:found.size,earned:completedStops.size,spent,rate:rate()})),{...before,earned:3})
      for (let n=0;n<=3;n++) {
        if (n) await click('.picks button:nth-child('+n+')')
        assert.equal(await ev(()=>cardData(true).stops.filter(s=>s.liked).length),n)
        if(n!==2) await download(true)
      }
      await close()
      assert.equal(await p.locator('#bouquet .earned').count(),3)
      if (!fullFirst) {
        await p.keyboard.press('F3')
        await click('#debug')
        await click('#debug')
      }
      await click('#resultsButton')
      assert.match(await p.locator('#panel h2').innerText(),/Путешествие завершено/)
      await download(false)
      await click('button:has-text("Открытка Донецка")')
      assert.ok(await ev(()=>routeDone() && won && chapterShown && found.size===12))
      assert.deepEqual(errors,[])
      console.log(fullFirst?'12 → 3':'3 → 12','Обе открытки, награды и избранное проверены')
      await p.close()
    }
  } finally {await b.close()}
})()
