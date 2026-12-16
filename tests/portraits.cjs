const { chromium } = require('playwright')
const { pathToFileURL } = require('node:url')

;(async () => {
  const browser = await chromium.launch()
  try {
    const page = await browser.newPage({ offline: true })
    await page.goto(pathToFileURL(process.argv[2] || 'index.html').href)
    for (const [width, height] of [[1366, 768], [390, 844]]) {
      await page.setViewportSize({ width, height })
      await page.evaluate(async () => {
        const img = document.querySelector('.menu-rosa')
        for (const [name, , slug] of narrators) {
          showPortrait(img, slug, name, 'curious')
          await img.decode()
          const rect = img.parentElement.getBoundingClientRect()
          if (rect.left + rect.width / 2 <= innerWidth / 2 || getComputedStyle(img).scale !== '-1 1')
            throw Error(name + ' смотрит от центра меню')
        }
      })
    }
    await page.click('#menu-play')
    await page.waitForSelector('#intro', { state: 'detached' })
    for (const [width, height] of [[390, 844], [667, 375], [1366, 768]]) {
      await page.setViewportSize({ width, height })
      await page.evaluate(async () => {
        const img = $('girl')
        const frame = img.parentElement
        const rect = frame.getBoundingClientRect()
        const floor = Math.min(innerHeight, document.querySelector('aside').getBoundingClientRect().top || innerHeight)
        const expectedGap = matchMedia('(max-width: 560px) and (min-height: 511px)').matches ? 62 : 0
        if (rect.left + rect.width / 2 >= innerWidth / 2)
          throw Error(`Портрет смещён вправо при ${innerWidth}×${innerHeight}`)
        if (Math.abs(floor - rect.bottom - expectedGap) > 1)
          throw Error(`Неверное положение портрета при ${innerWidth}×${innerHeight}, отступ ${floor - rect.bottom} вместо ${expectedGap} px`)
        for (const [name, , slug] of [['Роза', '', 'guide'], ...narrators]) {
          for (const mood of ['neutral', 'curious', 'serious', 'surprised', 'happy']) {
            showPortrait(img, slug, name, mood)
            await img.decode()
            for (const animation of img.getAnimations()) {
              animation.pause()
              if (animation.id === 'hop') animation.currentTime = animation.effect.getTiming().delay + 150
              if (animation.id === 'slide') animation.currentTime = 230
            }
            const sway = img.getAnimations().find(a => a.animationName === 'sway')
            for (const time of [0, 2200]) {
              sway.currentTime = time
              const style = getComputedStyle(img)
              const rise = -new DOMMatrix(style.transform === 'none' ? undefined : style.transform).m42
              const tilt = Math.abs(Math.sin(parseFloat(style.rotate) * Math.PI / 180))
              const edge = -parseFloat(style.bottom) - rise - tilt * img.offsetWidth / 2
              if (edge < 1 || style.scale !== 'none' || getComputedStyle(frame).clipPath === 'none')
                throw Error(slug + ' ' + mood + ' — виден край или неверное направление')
            }
            leavePortrait(img)
            const copy = document.body.lastElementChild
            if (copy.getBoundingClientRect().bottom !== rect.bottom ||
                getComputedStyle(copy.firstElementChild).transform !== getComputedStyle(img).transform)
              throw Error('Скачок при уходе ' + slug)
            copy.remove()
          }
        }
      })
      console.log(width, height, 'Проверены 30 портретов')
    }
  } finally {
    await browser.close()
  }
})()
