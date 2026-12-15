const { chromium } = require('playwright'),
  assert = require('node:assert/strict')
;(async () => {
  const browser = await chromium.launch()
  try {
    await Promise.all(
      [1366, 390, 1679].map(async (w) => {
        const p = await browser.newPage({
          viewport: { width: w, height: w === 390 ? 844 : w === 1679 ? 917 : 768 },
          offline: true,
        })
        p.setDefaultTimeout(8000)
        const errors = []
        p.on('pageerror', (e) => {
          errors.push(e.message)
          console.log(String(e))
        })
        const ev = (f) => p.evaluate(f),
          click = (s) => p.click(s),
          tile = async (id) =>
            p.mouse.click(...(await p.evaluate((i) => coords(i), id))),
          next = () => click('#speech .green')
        await p.goto(require('node:url').pathToFileURL(process.argv[2] || 'index.html').href)
        const gesture = async (target) => {
          await p.waitForTimeout(280)
          assert.equal(await ev(() => !$('hand').hidden), !!target)
          if (target) assert.equal(await ev(() => {
            const x = parseFloat($('hand').style.left), y = parseFloat($('hand').style.top)
            const el = document.elementFromPoint(x,y)
            return el === world ? allowed(tile({ clientX:x, clientY:y })) : !!el.closest('#dig,#action .green')
          }), true)
        }
        await p.waitForSelector('#intro', { state: 'detached' })
        assert.equal(await ev(() => step), 'dig')
        assert.equal(
          await ev(() =>
            Array.from(document.querySelectorAll('button'))
              .filter((b) => b.offsetWidth)
              .map((b) => b.id)
              .join(),
          ),
          'dig',
        )

        await gesture(true)
        await tile(8)
        assert.equal(await ev(() => selected), null)
        await click('#dig')
        await ev(() => {
          for (let i = 0; i < 20; i++) $('dig').click()
        })
        assert.equal(await ev(() => money), 10)
        await gesture(false)
        await next()
        await gesture(true)
        await tile(8)
        await gesture(true)
        await click('#action .green')
        await p.waitForTimeout(400)
        assert.equal(await ev(() => money), 0)
        await next()
        await next()
        await next()
        await gesture(true)
        await click('#dig')
        await ev(() => {
          for (let i = 0; i < 30; i++) $('dig').click()
        })
        await p.waitForTimeout(800)
        await gesture(true)
        await tile(w === 1366 ? 7 : w === 390 ? 9 : 15)
        await gesture(true)
        await click('#action .green')
        await next()
        await gesture(true)
        await tile(8)
        await gesture(true)
        await click('#action .green')
        await gesture(true)
        await tile(8)
        assert.equal(await ev(() => step), 'destination')
        await p.waitForTimeout(700)
        await gesture(true)
        await tile(2)
        assert.equal(await ev(() => rate()), 4.4)
        await gesture(true)
        await click('#dig')
        await ev(() => {
          for (let i=0; i<41; i++) $('dig').click()
        })
        await gesture(true)
        await tile(2)
        await gesture(true)
        await click('#action .green')
        assert.equal(await ev(() => cells.get(2).mine), 2)
        assert.equal(await ev(() => $('shade').classList.contains('visible')), true)
        await next()
        await next()
        await next()
        await p.waitForTimeout(650)

        assert.equal(await ev(() => rate()), 13.2)
        for (let visit = 0; visit < 2; visit++) {
          await p.click('#snapshot', { force: true })
          await click('.next')
          assert.equal(
            await ev(() =>
              document.querySelector('.photo').getAttribute('src'),
            ),
            'assets/0-0.jpg',
          )
          await p.keyboard.press('ArrowLeft')
          assert.equal(
            await ev(() =>
              document.querySelector('.photo').getAttribute('src'),
            ),
            'assets/191.jpg',
          )
          await p.keyboard.press('Escape')
        }
        await click('#speech button:not(.close)')
        await click('#speech .close')
        await gesture(false)
        await tile(2)
        await p.waitForTimeout(300)
        await ev(() => {
          money = 0
          for (let i = 0; i < 3; i++)
            document.querySelector('#action .green').click()
        })
        assert.equal(
          await ev(() => document.querySelectorAll('.shortage').length),
          3,
        )
        // Остальные покупки проверяем без ожидания накопления.
        await ev(() => (money = 200000))
        await click('#action .green')
        assert.equal(await ev(() => cells.get(2).mine), 3)
        assert.equal(await ev(() => $('build')), null)
        await p.keyboard.press('Escape')
        await ev(() => {
          idleSince -= 15000
          suggest(performance.now())
        })
        assert.equal(await ev(() => $('hint').hidden), false)
        assert.equal(await ev(() => $('hint2').hidden), true)
        await ev(() => { firstHintAt -= 2500; suggest(performance.now()) })
        assert.equal(await ev(() => $('hint2').hidden), false)
        assert.equal(await ev(() => $('hint2').textContent), 'Построй шахту!')
        await ev(() => { firstHintAt -= 6000; suggest(performance.now()) })
        assert.equal(await ev(() => $('hint').textContent), 'Построй шахту!')
        for (let i = 1; i < 12; i++) {
          await p.waitForFunction(() => !flight)
          assert.equal(await ev(() => $('count').textContent), i+'/12')
          const start = i < 2 ? 0 : i < 5 ? 2 : i < 8 ? 5 : 8
          const end = i < 2 ? 2 : i < 5 ? 5 : i < 8 ? 8 : 12
          assert.equal(await ev(() => $('progress').textContent), 'Ещё ' + (end-i))
          assert.ok(Math.abs(await ev(() => parseFloat($('bar').style.width))-100*(i-start)/(end-start)) < .001)
          const id = await ev(() => island.find(id => available(id) && !cells.has(id)))
          await tile(id)
          await click('#action button:has-text("Места")')
          assert.equal(await ev(() => document.querySelectorAll('.grid button:disabled').length), 11 - i)
          await click('.nextPlace')
          assert.equal(await ev(() => found.size), i + 1)
          if (i === 1) await next()
          if (i < 11) await click('#speech .close')
        }
        await next()
        await click('#speech .close')
        for (let i=1;i<6;i++) {
          const id = await ev(() => island.find(id => available(id) && !cells.has(id)))
          await tile(id)
          await click('#action button:has-text("Шахта")')
          assert.equal(await ev(() => mines()), i + 1)
          await p.waitForTimeout(800)
        }
        assert.equal(await ev(() => landCount() - cells.size),4)
        assert.equal(await ev(() => $('progress').textContent), 'Макс.')
        assert.equal(await ev(() => $('count').textContent), '12/12')
        await click('#album')
        await click('#panel > .green')
        const [d] = await Promise.all([
          p.waitForEvent('download'),
          click('#panel .green'),
        ])
        assert.equal(await d.failure(), null)
        assert.equal(await ev(() => hearts.has(0)), true)
        console.log(w, d.suggestedFilename())
        await p.reload()
        assert.equal(await ev(() => found.size), 0)
        assert.deepEqual(errors, [])
      }),
    )
  } finally {
    await browser.close()
  }
})()
