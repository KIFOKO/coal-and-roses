let step = 'dig'
let focusTarget
let skipped = false
let advance
$('skip').onclick = () => {
  skipped = true
  cancel()
  document.body.classList.remove('start')
  document.querySelector('header').hidden = false
  for (const id of ['brand','rate','xp','album','sfx','city-sound','sound']) $(id).hidden = false
  guide('free')
  update()
}
// Перехватываем клик до обработчиков карты, чтобы он выполнял одно действие.
document.addEventListener('click', e => {
  if (panel.open || !advance || e.target.closest('#skip, #inspector, #debug, #fullscreen-toggle, #main-menu')) return
  e.stopPropagation()
  advance()
}, true)

const lessonKeywords = {
  dig: '10 раз', balance: 'добычу за клик', mineTile: 'участок с плюсом',
  firstMine: 'Построй шахту', income: '2 угля в секунду', save: '25 угля',
  parkTile: 'новый участок', firstPark: 'Парк кованых фигур', vein: 'жиле ×2',
  selectMine: 'Нажми на шахту', relocate: 'Перенести', destination: 'углём ×2',
  saveUpgrade: '40 угля', upgradeTile: 'шахту на жиле', upgradeAction: 'Улучшить',
  upgraded: 'Построй арену', growth: 'ещё шахту',
}
function guide(next, target, proceed) {
  $('hand').hidden = true
  step = next
  syncRoses()
  focusTarget = target
  requestAnimationFrame(spotlight)
  advance = proceed
  $('skip').hidden = skipped || step === 'free'
  document.body.classList.toggle('reading', Boolean(proceed))
  paused = Boolean(proceed)
  for (const drop of $('rain').getAnimations({ subtree: true })) {
    if (paused) drop.pause()
    else drop.play()
  }
  last = performance.now()
  hover = null
  hideHints()
  document
    .querySelectorAll('.focus')
    .forEach((el) => el.classList.remove('focus'))
  if (target) $(target).classList.add('focus')
  $('dig').disabled = !['dig', 'save', 'saveUpgrade', 'free'].includes(step)
  for (const id of ['album', 'sfx', 'city-sound', 'sound', 'help'])
    $(id).disabled = step !== 'free' || (id === 'city-sound' && !window.AudioContext)
  if (step === 'free') {
    resetHint()
    hideGuide()
    return
  }
  $('snapshot').hidden = true
  if (next === 'parkStory') { $('guide').hidden = true; return }
  const line = document.createElement('p')
  highlight(line, rosa.lessons[next], lessonKeywords[next])
  $('speech').replaceChildren(line)
  setNarrator(next === 'growth', lessonMoods[next])
  if (proceed) $('speech').append(button('Дальше →', null, 'green'))
}
function hello() {
  guide('dig', 'dig')
}
function tutorialTick() {
  if (step === 'dig' && money >= 10) {
    document.body.classList.remove('start')
    document.querySelector('header').hidden = false
    $('rate').hidden = true
    guide('balance', 'stats', () => guide('mineTile'))
  } else if (step === 'saveUpgrade' && money >= 40) {
    guide('upgradeTile')
  } else if (step === 'save' && money >= prices[0]) {
    guide('parkTile')
  }
}
function afterMine() {
  $('rate').hidden = $('xp').hidden = false
  update()
  guide('income', 'digbox', () => guide('save', 'dig'))
}
function afterPark() {
  guide('parkStory')
  gallery(places[0])
  panel.addEventListener('close', () => {
    if (step === 'parkStory') guide('vein', null, () => guide('selectMine'))
  }, {once:true})
}
function afterMove() {
  guide('saveUpgrade', 'dig')
  tutorialTick()
}
function afterUpgrade() {
  for (const id of ['brand','album','sfx','city-sound','sound']) $(id).hidden = false
  guide('upgraded', null, () => guide('free'))
}
function allowed(id) {
  if (!available(id) || paused || reveal(id, performance.now()) < .8) return false
  switch (step) {
    case 'mineTile':
    case 'selectMine':
      return id === 8
    case 'parkTile':
      return !cells.has(id)
    case 'upgradeTile':
    case 'destination':
      return rich(id)
    case 'free':
      return true
    default:
      return false
  }
}

// Показываем жест для игровых действий, включая ускорение добычи.
const lessonTiles = { mineTile: 8, parkTile: 9, selectMine: 8, destination: 2, upgradeTile: 2 }
function pointHand() {
  const hand = $('hand')
  const id = lessonTiles[step]
  const button = focusTarget === 'dig' ? $('dig') : action.hidden ? null : action.querySelector('.green')
  hand.hidden = paused || step === 'free' || (!button && id === undefined)
  if (hand.hidden) return
  let x, y
  if (button) {
    // Размеры до transform, чтобы не ловить начало анимации кнопки.
    const box = button.getBoundingClientRect()
    x = box.left + box.width / 2 + button.offsetWidth * .19
    y = box.top + box.height / 2 + button.offsetHeight * .24
  } else {
    ;[x,y] = coords(id)
    if (cells.has(id)) y -= unit * .15
  }
  hand.classList.toggle('choose', !button)
  hand.classList.toggle('left', x > innerWidth - 80)
  hand.classList.toggle('up', y > innerHeight - 80)
  hand.style.left = x + 'px'
  hand.style.top = y + 'px'
}

function spotlight() {
  const shade = $('shade')
  shade.classList.toggle('visible', step !== 'free')
  if (!unit) return
  pointHand()
  if (step === 'free') return
  // Сохраняем один круг на всю группу действий, включая меню участка.
  let x = cx, y = cy
  let radius = unit * 2.25
  const area = ['dig', 'digbox'].includes(focusTarget) ? $('dig')
    : focusTarget === 'xp' ? $('stats') : focusTarget && $(focusTarget)
  if (area) {
    const rect = area.getBoundingClientRect()
    x = rect.x + rect.width / 2
    y = rect.y + rect.height / 2
    radius = Math.max(Math.min(innerWidth, innerHeight) * .27, Math.hypot(rect.width, rect.height) * .62)
    if (['album','sound'].includes(focusTarget)) {
      x = rect.left + rect.width / 2
      radius = Math.max(radius, mobile() ? 128 : 195)
    }
  } else if (['vein','destination','upgradeTile','upgradeAction','upgraded'].includes(step)) {
    x += unit * 1.25
    radius = unit * 1.82
  } else if (step === 'growth') {
    const points = emerging.map(coords)
    x = points.reduce((s,p) => s+p[0],0) / points.length
    y = points.reduce((s,p) => s+p[1],0) / points.length
    radius = Math.max(...points.map(p => Math.hypot(p[0]-x,p[1]-y))) + unit
  }
  if (!action.hidden) {
    const r = action.getBoundingClientRect()
    radius = Math.max(radius, Math.hypot(Math.max(x-r.left,r.right-x), y-r.top) + 32)
  }
  shade.style.setProperty('--spot-x', x + 'px')
  shade.style.setProperty('--spot-y', y + 'px')
  shade.style.setProperty('--spot-r', Math.max(radius, Math.min(innerWidth,innerHeight)*.3) + 'px')
}
window.addEventListener('resize', () => requestAnimationFrame(spotlight))
window.addEventListener("load", spotlight)

let idleSince = 0
let firstHintAt = null
const hints = [$('hint'), $('hint2')]
function hideHints() {
  firstHintAt = null
  for (const hint of hints) hint.hidden = true
}
function resetHint() {
  idleSince = performance.now()
  hideHints()
}
function suggest(now) {
  const elapsed = now - idleSince - 14000
  if (step !== 'free' || panel.open || choice || !action.hidden || elapsed < 0) return hideHints()
  const empty = island.filter(id => available(id) && !cells.has(id))
  const pending = nextStop()
  if (pending !== undefined && !$('album').hidden && $('guide').hidden) {
    const r = $('album').getBoundingClientRect()
    hints[0].textContent = pending === 0 ? 'Найди скамейку в альбоме' : 'Задание в альбоме!'
    hints[0].style.left = Math.max(90,Math.min(innerWidth-90,r.left+r.width/2))+'px'
    hints[0].style.top = (bottomPanel()?r.top-60:r.bottom+12)+'px'
    hints[0].hidden = false
    hints[1].hidden = true
    return
  }
  const options = []
  if (money >= prices[found.size]) options.push(['Открой место!', empty.filter(id => !rich(id)).concat(empty)])
  if (mines() < tier()+2 && money >= minePrice()) options.push(['Построй шахту!', empty.filter(rich).concat(empty)])
  if (firstHintAt === null) firstHintAt = now
  const shown = now - firstHintAt
  if (Math.floor(shown / 6000) % 2) options.reverse()
  const upgrades = [...cells].filter(([,b]) => b.mine && b.mine < 3 && money >= upgradePrice(b)).map(([id]) => id)
  if (upgrades.length) options.splice(shown >= 2000 ? 0 : 1, 0, ['Улучши шахту!', upgrades])
  if (!options.length) return hideHints()
  // Сначала закрепляем подсказку шахты у звёзд. Свободный участок можно сменить.
  const used = []
  for (const hint of hints) {
    let spot
    while (options.length && (hint === hints[0] || shown >= 2000)) {
      const [text, ids] = options.shift()
      // На тесной карте поднимаем второе облако на строку выше.
      for (const lift of (ids === upgrades ? [0] : [0, 60])) {
        for (const id of ids) {
          const [cx,cy] = coords(id)
          const x = Math.max(80, Math.min(innerWidth-80, cx))
          const y = Math.max(mobile()?75:105, cy - unit*(cells.has(id) ? .76 : .48) - (cells.has(id) ? 61 : 44) - lift)
          if (used.some(p => p.id === id || (Math.abs(p.x-x)<155 && Math.abs(p.y-y)<56))) continue
          spot = { id, x, y, text, lift }
          break
        }
        if (spot) break
      }
      if (spot) break
    }
    hint.hidden = !spot
    if (!spot) continue
    used.push(spot)
    hint.classList.toggle('raised', !!spot.lift)
    hint.textContent = spot.text
    hint.style.left = spot.x + 'px'
    hint.style.top = spot.y + 'px'
  }
}
setInterval(() => suggest(performance.now()), 750)
