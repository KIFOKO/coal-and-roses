const { chromium } = require('playwright'),
  assert = require('node:assert/strict')
;(async () => {
  const browser = await chromium.launch()
  try {
    const url = require('node:url').pathToFileURL(process.argv[2] || 'index.html').href
    const touch = await browser.newPage({ offline: true, hasTouch: true })
    await touch.goto(url)
    await touch.tap('#menu-play')
    await touch.waitForSelector('#intro', { state: 'detached' })
    await touch.tap('#skip')
    for (const [width, height] of [
      [320,568], [360,640], [390,844], [412,915], [768,1024],
      [667,375], [844,390], [821,600], [1024,768], [1366,768],
    ]) {
      await touch.setViewportSize({ width, height })
      await touch.tap('#dig')
      const obscured = await touch.evaluate(() =>
        ['#stats i', '#dig i', '#album', '#sound', '#sfx', '#city-sound'].filter(selector => {
          const el = document.querySelector(selector)
          const r = el.getBoundingClientRect()
          const center = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)
          return !el.contains(center) || r.x < 0 || r.right > innerWidth ||
            r.y < 0 || r.bottom > innerHeight ||
            (el.tagName === 'I' && getComputedStyle(el).backgroundImage === 'none')
        }),
      )
      assert.deepEqual(obscured, [], width + '×' + height)
    }
    await touch.close()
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
        await p.goto(url)
        assert.equal(await ev(() => gameStarted), false)
        await click('#menu-play')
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
          'fullscreen-toggle,dig,rose-park,rose-arena,rose-garden,skip',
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
        await p.mouse.click(4, 4)
        assert.equal(await ev(() => step), 'mineTile')
        await gesture(true)
        await tile(8)
        await gesture(true)
        await click('#action .green')
        await p.waitForTimeout(400)
        assert.equal(await ev(() => money), 0)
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
        await p.waitForSelector('.challenge')
        assert.match(await p.locator('.history').innerText(),/Джон Юз/)
        await click('.challenge button')
        assert.equal(await ev(()=>completedStops.size),0)
        await click('.prev')
        await click('.challenge button')
        assert.equal(await ev(()=>completedStops.size),1)
        await click('.challenge .green')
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
        await p.waitForTimeout(650)

        assert.equal(await ev(() => rate()), 13.2)
        await tile(w === 1366 ? 7 : w === 390 ? 9 : 15)
        await click('#action button:has-text("Фото и факт")')
        assert.equal(await ev(() => $('speech').dataset.name), 'Джон Юз')
        for (let visit = 0; visit < 2; visit++) {
          await p.click('#snapshot', { force: true })
          await click('.next')
          assert.ok(await ev(() => panel.scrollWidth === panel.clientWidth &&
            document.documentElement.scrollWidth === innerWidth))
          assert.equal(
            await ev(() =>
              document.querySelector('.photo').getAttribute('src'),
            ),
            'assets/park-2.jpg',
          )
          await p.keyboard.press('ArrowLeft')
          assert.equal(
            await ev(() =>
              document.querySelector('.photo').getAttribute('src'),
            ),
            'assets/park-1.jpg',
          )
          await p.keyboard.press('Escape')
        }
        await click('#speech button:not(.close)')
        await click('#speech .close')
        await gesture(false)
        await tile(2)
        await tile(2)
        assert.equal(await ev(() => action.hidden && selected === null), true)
        await ev(() => { money = 0; update() })
        await tile(2)
        const upgrade = p.locator('#action [data-price]')
        assert.equal(await upgrade.isDisabled(), true)
        assert.match(await upgrade.innerText(), /Ещё/)
        await ev(() => { money = 119; last = performance.now() })
        await p.waitForSelector('#action [data-price].green:enabled')
        await tile(2)
        const empty = await ev(() => island.find(id => available(id) && !cells.has(id)))
        await ev(() => { money = 0; update() })
        await tile(empty)
        assert.equal(await p.locator('#action [data-price]:disabled').count(), 2)
        await ev(() => { money = 69; last = performance.now() })
        await p.waitForSelector('#action [data-price="70"].green:enabled')
        assert.equal(await p.locator('#action [data-price="100"]').isDisabled(), true)
        await ev(() => { money = 99; $('dig').click() })
        assert.equal(await p.locator('#action [data-price].green:enabled').count(), 2)
        await tile(empty)
        assert.equal(await ev(() => action.hidden), true)
        await tile(2)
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
          assert.equal(await ev(() => $('progress').textContent), 'Ещё ' + (end-i) + (end-i===1 ? ' место' : ' места'))
          assert.ok(Math.abs(await ev(() => parseFloat($('bar').style.width))-100*(i-start)/(end-start)) < .001)
          const id = await ev(() => island.find(id => available(id) && !cells.has(id)))
          await tile(id)
          await click('#action button:has-text("Места")')
          assert.equal(await ev(() => document.querySelectorAll('.grid button:disabled').length), 11 - i)
          await click('.nextPlace')
          assert.equal(await ev(() => found.size), i + 1)
          if (i === 1) await next()
          assert.ok(await ev(() => $('speech').dataset.name === narrators[tier()][0]))
          if ([1,4,7,11].includes(i)) {
            assert.ok(await ev(() => !$('gain').hidden && $('gain').textContent.endsWith('+' + power() + ' за клик')))
          }
          if (i < 11) await click('#speech .close')
        }
        assert.equal(await ev(() => $('resultsButton').hidden), false)
        const total = await ev(() => {
          const number = row => Number(result[row][1].replace(/\s/g,''))
          return fmt(number(2) + number(3))
        })
        await next()
        await p.waitForSelector('.results',{state:'attached'})
        assert.equal(await ev(() => result[0][1]), total)
        assert.equal(await ev(() => result[6][1]), 1)
        await click('#panel .close')
        await click('#speech .close')
        await click('#resultsButton')
        await p.waitForSelector('.results',{state:'attached'})
        await click('#panel .close')
        await p.waitForFunction(() => $('rain').childElementCount === 1)
        await p.waitForTimeout(500)
        assert.equal(await ev(() => $('rain').childElementCount), 1)
        for (let i=1;i<6;i++) {
          const id = await ev(() => island.find(id => available(id) && !cells.has(id)))
          await tile(id)
          await click('#action button:has-text("Шахта")')
          assert.equal(await ev(() => mines()), i + 1)
          await p.waitForTimeout(800)
        }
        assert.equal(await ev(() => landCount() - cells.size), 1)
        await p.waitForFunction(() => $('rain').childElementCount >= 16)
        assert.equal(await ev(() => $('progress').textContent), 'Макс.')
        assert.equal(await ev(() => $('count').textContent), '12/12')
        await click('#album')
        await click('.grid button:first-child')
        assert.ok(await ev(() => panel.offsetWidth < innerWidth && panel.offsetHeight < innerHeight))
        assert.match(await ev(() => getComputedStyle(panel, '::backdrop').backdropFilter), /blur/)
        assert.ok(await ev(() => panel.querySelector('.history').textContent.includes(places[0].history)))
        await click('.gallery button:has-text("К альбому")')
        await click('#panel > .green')
        assert.equal(await ev(() => result[6][1]), 1)
        const [d] = await Promise.all([
          p.waitForEvent('download'),
          click('#panel .green'),
        ])
        assert.equal(await d.failure(), null)
        assert.equal(await ev(() => hearts.has(0)), true)
        console.log(w, d.suggestedFilename())
        await p.reload()
        await click('#menu-play')
        assert.equal(await ev(() => found.size), 0)
        await click('#skip')
        assert.equal(await ev(() => step), 'free')
        assert.equal(await ev(() => money), 0)
        await click('#rose-garden')
        assert.match(await p.locator('#toast').innerText(),/Арена/)
        assert.equal(await ev(() => completedStops.size), 0)
        assert.deepEqual(errors, [])
      }),
    )
  } finally {
    await browser.close()
  }
})()
