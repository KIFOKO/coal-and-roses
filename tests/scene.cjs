const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const { pathToFileURL } = require('node:url')
;(async () => {
  const browser = await chromium.launch()
  try {
    for(const width of [1366,390]) {
      const p = await browser.newPage({offline:true,viewport:{width,height:width===390?844:768}})
      p.setDefaultTimeout(6000)
      const errors = []
      p.on('pageerror', e=>{ errors.push(e.message); console.error(e.message) })
      await p.goto(pathToFileURL('index.html').href)
      await p.waitForSelector('#intro',{state:'detached'})
      assert.equal(await p.locator('#debug').isVisible(),false)
      await p.keyboard.press('F3')
      for(const count of [2,5,8,12]) {
        await p.click('#debug')
        assert.equal(await p.evaluate(()=>found.size),count)
        assert.ok(await p.evaluate(()=>[...cells.keys()].every(available) &&
          Math.abs(manual+passive-spent-money)<.001 && money>0 && mines()===tier()+2))
        if(count===5) {
          await p.keyboard.press('F2')
          await p.click('#inspector details:nth-child(3) summary')
          await p.locator('#tiles-hue').press('Home')
          assert.equal(await p.evaluate(()=>grade.tiles.hue),-180)
          assert.equal(await p.evaluate(()=>grade.buildings.hue),0)
          await p.click('#inspector .save')
          const [file] = await Promise.all([p.waitForEvent('download'),p.click('#exportGrade')])
          const raw = await require('node:fs/promises').readFile(await file.path(),'utf8')
          assert.equal(JSON.parse(raw.slice('const defaultGrade = '.length)).tiles.hue,-180)
          await p.keyboard.press('F2')
        }
        await p.waitForTimeout(1400)
      }
      assert.equal(await p.evaluate(()=>step),'postcard')
      await p.click('#speech .green')
      await p.click('#panel .close')
      await p.click('#speech .close')
      assert.equal(await p.evaluate(()=>landCount()-cells.size),1)
      await p.reload()
      assert.equal(await p.evaluate(()=>grade.tiles.hue),-180)
      assert.equal(await p.evaluate(()=>found.size),0)
      assert.deepEqual(errors,[])
      await p.close()
      console.log(width,'Все уровни, добыча и настройки проверены')
    }
  } finally { await browser.close() }
})()
