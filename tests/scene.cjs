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
      await p.click('#menu-play')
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
          await p.click('#inspector details:last-child summary')
          assert.equal(await p.locator('#shadow-sprite option').count(),15)
          await p.selectOption('#shadow-sprite','tower')
          await p.locator('#shadow-opacity').press('Home')
          assert.equal(await p.evaluate(()=>grade.shadows.tower.opacity),0)
          assert.ok(await p.evaluate(()=>grade.shadows.park.opacity>0))
          await p.click('#inspector .save')
          const [file] = await Promise.all([p.waitForEvent('download'),p.click('#exportGrade')])
          const raw = await require('node:fs/promises').readFile(await file.path(),'utf8')
          assert.equal(JSON.parse(raw.slice('const defaultGrade = '.length)).tiles.hue,-180)
          assert.equal(JSON.parse(raw.slice('const defaultGrade = '.length)).shadows.tower.opacity,0)
          await p.keyboard.press('F2')
        }
        await p.waitForTimeout(1400)
      }
      assert.ok(await p.evaluate(()=>step==='free' && !completedStops.size && won && simulatedSeconds>0))
      await p.click('#speech .green')
      await p.click('#panel .close')
      await p.click('#speech .close')
      assert.equal(await p.evaluate(()=>landCount()-cells.size),1)
      await p.waitForFunction(()=>groundKey && cx===mapCenter)
      assert.ok(await p.evaluate(()=>{
        const button = $('resultsButton')
        const r = $('journey').getBoundingClientRect()
        const animations = button.getAnimations({subtree:true})
        const hop = animations.find(a=>a.animationName==='resultsHop')
        const shine = animations.find(a=>a.animationName==='resultsShine')
        return Math.abs(r.x+r.width/2-mapCenter)<1 && hop && shine &&
          hop.startTime===shine.startTime && hop.effect.getTiming().duration===shine.effect.getTiming().duration
      }))
      // Сравниваем непрозрачность бортика до и после показа передних крон.
      assert.ok(await p.evaluate(()=>{
        const copy = document.createElement('canvas')
        copy.width = world.width
        copy.height = world.height
        c = copy.getContext('2d')
        terrain(performance.now())
        const raw = c.getImageData(0,0,copy.width,copy.height).data
        c = ctx
        const ground = $('ground').getContext('2d').getImageData(0,0,copy.width,copy.height).data
        return raw.some((v,i)=>i%4===3 && v===255 && ground[i]===0)
      }))
      await p.mouse.click(...await p.evaluate(()=>coords(island.find(id=>available(id)&&!cells.has(id)))))
      assert.equal(await p.locator('#action button:disabled').textContent(),'В разработке')
      await p.click('#action button:has-text("Итоги")')
      await p.waitForSelector('.results',{state:'attached'})
      assert.ok(await p.evaluate(()=>[...cells].every(([id,b])=>
        tiles.get(id).surface === ((!b.mine && places[b.place].natural) ? 'natural' : 'slab'))))
      assert.ok(await p.evaluate(()=>[0,3,5].every(kind=>{
        const {trees} = sceneryTile(kind)
        return !trees.getContext('2d').getImageData(0,0,trees.width,trees.height).data.some(Boolean)
      })))
      await p.reload()
      assert.equal(await p.evaluate(()=>grade.shadows.tower.opacity),0)
      assert.equal(await p.evaluate(()=>grade.tiles.hue),-180)
      assert.equal(await p.evaluate(()=>found.size),0)
      assert.deepEqual(errors,[])
      await p.close()
      console.log(width,'Все уровни, добыча и настройки проверены')
    }
  } finally { await browser.close() }
})()
