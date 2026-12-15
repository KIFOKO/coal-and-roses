// Use the embedded PNG directly. Blob URLs fail on file:// in Firefox,
// and the full sheet exceeds Chromium's CSS custom property size limit.
const spriteStyle = document.createElement('style')
spriteStyle.textContent = `i[data-art] { background-image: url("${SHEET_URL}"); }`
document.head.append(spriteStyle)
const panel = $('panel'),
  action = $('action')
let toastTimer,
  audio,
  music,
  won = false
const fmt = (n) => Math.floor(n).toLocaleString('ru-RU')
function art(i) {
  return '<i data-art="' + i + '"></i>'
}
function paintIcons() {
  document.querySelectorAll('i[data-art]').forEach((el) => {
    const n = +el.dataset.art
    el.style.backgroundPosition =
      ((n % 4) * 100) / 3 + '% ' + (Math.floor(n / 4) * 100) / 3 + '%'
  })
}
function note(freq = 440, length = 0.09, delay = 0) {
  if (!music) return
  const o = audio.createOscillator(),
    g = audio.createGain(),
    t = audio.currentTime + delay
  o.frequency.value = freq
  o.type = 'triangle'
  g.gain.setValueAtTime(0.085, t)
  g.gain.exponentialRampToValueAtTime(0.001, t + length)
  o.connect(g).connect(audio.destination)
  o.start(t)
  o.stop(t + length)
}
let beat = 0,
  tune
$('sound').setAttribute('aria-pressed', 'false')
$('sound').onclick = () => {
  audio ??= new AudioContext()
  audio.resume()
  music = !music
  $('sound').setAttribute('aria-pressed', String(music))
  $('sound').ariaLabel = music ? 'Выключить музыку' : 'Включить музыку'
  clearInterval(tune)
  if (music) {
    note(660)
    tune = setInterval(() => {
      const f = [
        330, 392, 494, 587, 523, 494, 392, 294, 262, 330, 392, 494, 440, 392,
        330, 294,
      ][beat++ % 16]
      note(f, 0.45)
      if (beat % 4 === 1) note(f / 2, 1.15)
    }, 480)
  }
}
function toast(text) {
  $('toast').textContent = text
  $('toast').hidden = false
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => ($('toast').hidden = true), 2500)
}
function progressWidth() {
  const t = tier()
  if (t === 4) return 100
  return (
    (100 * (found.size - thresholds[t])) /
    (thresholds[t + 1] - thresholds[t])
  )
}
function update() {
  if (!action.hidden) refreshOffers()
  const t = tier(),
    n = found.size
  $('coal').textContent = fmt(money)
  $('rate').textContent =
    '+' + rate().toFixed(1).replace(/\.0$/, '').replace('.', ',') + ' / сек'
  $('power').textContent = '+' + power()
  $('tool').textContent = tools[t]
  $('count').textContent = n + '/12'
  if (!flight && !$('xp').hidden) {
    $('level').textContent = t + 1
    $('progress').textContent =
      t === 4 ? 'Макс.' : 'Ещё ' + (thresholds[t + 1] - n)
    $('bar').style.width = progressWidth() + '%'
  }
}
let clicks = 0, manual = 0, passive = 0, moves = 0, spent = 0, result
let simulatedSeconds = 0
let gameStarted = false, started = 0
let last = started
function tick() {
  if (!gameStarted) return
  const now = performance.now()
  if (!paused) {
    const income = rate() * (now - last) / 1000
    passive += income
    money += income
  }
  last = now
  tutorialTick()
  update()
}
setInterval(tick, 200)
$('dig').onclick = (e) => {
  const n = power()
  clicks++
  manual += n
  money += n
  update()
  play('dig')
  burst()
  tutorialTick()
  const f = document.createElement('span')
  f.className = 'float'
  f.textContent = '+' + n
  const box = $('dig').getBoundingClientRect()
  f.style.left = box.left + box.width * 0.3 + Math.random() * 30 + 'px'
  f.style.top = box.top + 'px'
  document.body.append(f)
  setTimeout(() => f.remove(), 780)
}
function button(text, fn, cls = '') {
  const el = document.createElement('button')
  el.className = cls
  el.innerHTML = text
  el.onclick = fn
  return el
}
function closeBtn(parent, fn) {
  const b = button('×', fn, 'close')
  b.setAttribute('aria-label', 'Закрыть')
  parent.append(b)
}
function hideGuide() {
  $('snapshot').hidden = true
  $('guide').hidden = true
  $('help').hidden = false
}
function setNarrator(inCity) {
  const [name, role, portrait] = inCity ? narrators[tier()] : ['Роза', '', 'guide']
  $('girl').src = 'assets/' + portrait + '.png'
  $('girl').alt = name
  $('speech').dataset.name = name
  $('guide').classList.toggle('historical', inCity)
  if (role) {
    const bio = document.createElement('small')
    bio.textContent = role
    $('speech').prepend(bio)
  }
}
function say(html, id = null) {
  const s = $('speech')
  $('snapshot').hidden = true
  $('guide').dataset.mood =
    id === null
      ? 'hi'
      : found.size === 12
        ? 'win'
        : hearts.has(id)
          ? 'heart'
          : 'new'
  s.innerHTML = html
  setNarrator(true)
  closeBtn(s, hideGuide)
  $('guide').hidden = false
  $('help').hidden = true
}
function modal(title) {
  panel.classList.remove('gallery')
  panel.onkeydown = null
  panel.innerHTML = '<h2>' + title + '</h2>'
  closeBtn(panel, () => panel.close())
  if (!panel.open) panel.showModal()
}
panel.onclick = (e) => {
  if (e.target !== panel) return
  const r = panel.getBoundingClientRect()
  if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
    panel.close()
}
function story(id) {
  const p = places[id]
  say('<h2>' + p.name + '</h2><p></p>', id)
  $('speech').querySelector('p').textContent = rosa.stories[p.name]
  const s = $('speech')
  const snapshot = $('snapshot')
  snapshot.hidden = false
  snapshot.firstElementChild.src = 'assets/' + p.photo + '.jpg'
  snapshot.firstElementChild.alt = 'Смотреть фотографии · ' + p.name
  snapshot.onclick = () => gallery(p, false, refresh)
  const fav = button('', () => {
    hearts.has(id) ? hearts.delete(id) : hearts.add(id)
    refresh()
    play('open')
  })
  function refresh() {
    $('guide').dataset.mood = hearts.has(id)
      ? 'heart'
      : found.size === 12
        ? 'win'
        : 'new'
    fav.textContent = hearts.has(id) ? '♥ В избранном' : '♡ В избранное'
  }
  refresh()
  s.append(fav)
  if (found.size === 12) s.append(button('Итоги и открытка', finish, 'green'))
}
function gallery(p, fromAlbum = false, onChange) {
  const id = places.indexOf(p)
  modal(p.name)
  panel.classList.add('gallery')
  const photo = document.createElement('img')
  photo.className = 'photo'
  let index = 0
  const files = [p.photo, ...p.extra]
  const count = document.createElement('p')
  function slide(delta) {
    index = (index + delta + files.length) % files.length
    photo.src = 'assets/' + files[index] + '.jpg'
    photo.alt = p.name + ' · ' + (index + 1)
    count.innerHTML =
      index +
      1 +
      ' / ' +
      files.length +
      ' · Архив Wikimedia Commons · <a href="CREDITS.md" target="_blank">Авторы</a>'
    photo.animate(
      [
        { opacity: 0.35, transform: 'translateX(' + delta * 18 + 'px)' },
        { opacity: 1, transform: 'none' },
      ],
      240,
    )
    play('scroll')
  }
  const prev = button('‹', () => slide(-1), 'prev')
  const next = button('›', () => slide(1), 'next')
  prev.ariaLabel = 'Предыдущее фото'
  next.ariaLabel = 'Следующее фото'
  const stage = document.createElement('div')
  stage.className = 'stage'
  stage.append(photo, prev, next)
  const history = document.createElement('p')
  history.className = 'history'
  history.textContent = p.history
  const controls = document.createElement('div')
  const favorite = button('', () => {
    hearts.has(id) ? hearts.delete(id) : hearts.add(id)
    refresh()
    onChange?.()
    play('open')
  })
  function refresh() {
    favorite.textContent = hearts.has(id) ? '♥ В избранном' : '♡ В избранное'
  }
  refresh()
  controls.append(favorite)
  if (fromAlbum) controls.append(button('К альбому', () => collection(false)))
  panel.append(stage, history, count, controls)
  panel.querySelector('.close').focus()
  panel.onkeydown = (e) => {
    if (e.key === 'ArrowLeft') slide(-1)
    if (e.key === 'ArrowRight') slide(1)
  }
  slide(0)
}
function cancel() {
  $('placement').hidden = true
  choice = selected = hover = null
  action.hidden = true
}
function positionMenu() {
  if (action.hidden) return
  const [x, y] = selected === null ? [cx, cy] : coords(selected)
  const width = mobile() ? 94 : 126
  const left = 5,
    right = bottomPanel() ? innerWidth - 5 : document.querySelector('aside').getBoundingClientRect().left - 8
  const gap = Math.min(unit * 1.65, right - left - 2 * width)
  const nearEdge = Math.min(x - left, right - x) < width + gap / 2
  action.classList.toggle('edge', nearEdge)
  action.style.setProperty(
    '--caption',
    Math.min(115, Math.max(38, unit * 0.85)) + 'px',
  )
  action.style.setProperty('--gap', Math.max(0, gap) + 'px')
  const half = action.offsetWidth / 2
  action.style.left = Math.max(left + half, Math.min(right - half, x)) + 'px'
  action.style.top =
    Math.max(
      mobile() ? 128 : 156,
      Math.min(
        nearEdge ? y - unit * 0.5 - 42 : y,
        innerHeight - (bottomPanel() ? 180 : 90),
      ),
    ) + 'px'
}
window.addEventListener('resize', positionMenu)
function offer(label, price, buy) {
  const b = button(label + '<br>' + fmt(price) + ' угля<small></small>', buy)
  b.dataset.price = price
  return b
}
function refreshOffers() {
  for (const b of action.querySelectorAll('[data-price]')) {
    const deficit = Number(b.dataset.price) - Math.floor(money)
    b.disabled = deficit > 0
    b.classList.toggle('green', !b.disabled)
    const status = b.querySelector('small')
    const text = b.disabled ? 'Ещё ' + fmt(deficit) : 'Доступно'
    if (status.textContent !== text) status.textContent = text
  }
}
function menu(title, ...buttons) {
  if (step === 'free') hideGuide()
  hideHints()
  action.innerHTML = '<div>' + title + '</div>'
  action.append(...buttons)
  if (step === 'free') {
    const close = button('×', cancel, 'dismiss')
    close.ariaLabel = 'Отмена'
    action.append(close)
  }
  action.hidden = false
  refreshOffers()
  positionMenu()
  if (step !== 'free') spotlight()
}
function check(id, price) {
  if (money >= price) return true
  play('error')
  shortage(id, price - Math.floor(money))
  return false
}
function pick(b) {
  if (b.mine && mines() >= tier() + 2) {
    toast(
      tier() === 4
        ? 'Все шахты построены'
        : 'Повышай уровень города, чтобы строить больше шахт',
    )
    return
  }
  if (!b.mine && b.place !== found.size) return
  choice = b
  build(selected)
}
function placement(title) {
  hideGuide()
  action.hidden = true
  $('placement').hidden = false
  $('placement').textContent = title + ' · Выбери участок '
  $('placement').append(button('×', cancel))
}
function move(id) {
  selected = id
  choice = { ...cells.get(id), from: id }
  action.hidden = true
  if (step === 'relocate')
    guide('destination')
  else placement('Бесплатный перенос')
}
function build(id, fast = false) {
  if (cells.has(id)) {
    toast('Участок занят')
    return
  }
  tick()
  const previous = landCount()
  const moving = choice.from !== undefined,
    old = tier(),
    oldPower = power(),
    b = { ...choice }
  if (moving) {
    moves++
    cells.delete(b.from)
    delete b.from
  } else {
    const price = b.mine ? minePrice() : prices[found.size]
    if (!check(id, price)) {
      if (!action.hidden) choice = null
      return
    }
    spent += price
    money -= price
    if (b.mine) b.order = mines() + 1
    else found.add(b.place)
  }
  cells.set(id, b)
  if (!fast) syncCitySound()
  lastBuild = id
  builtAt = performance.now()
  cancel()
  if (step === 'free') hideGuide()
  if (fast) return
  if (!moving) expand(previous)
  resetHint()
  if (tier() !== old) {
    levelEffect(oldPower)
    note(784, 0.4, 0.22)
  }
  if (!moving && !b.mine) award(id, old)
  update()
  play(moving || b.mine ? 'build' : 'open')
  if (moving) {
    if (step === 'destination') afterMove()
    return
  }
  if (step === 'firstMine') return afterMine()
  if (step === 'firstPark') return afterPark()
  if (!b.mine) {
    if (found.size === 2 && !skipped) {
      guide('growth', null, () => {
        guide('free')
        story(b.place)
      })
    } else if (found.size < 12) story(b.place)
    checkVictory()
  }
}
function checkVictory() {
  if (found.size !== places.length || won) return
  won = true
  result = statistics()
  guide('postcard', 'album', () => {
    guide('free')
    story(places.length - 1)
    $('resultsButton').hidden = false
    finish()
  })
  confetti()
}
function inspect(id) {
  play('select')
  cancel()
  selected = id
  const b = cells.get(id)
  if (step === 'mineTile') {
    guide('firstMine')
    return menu(
      'Свободный участок',
      button('Шахта<br>10 угля', () => pick({ mine: 1 }), 'green'),
    )
  }
  if (step === 'parkTile') {
    guide('firstPark')
    return menu(
      'Первое место',
      button('Парк<br>25 угля', () => pick({ place: 0 }), 'green'),
    )
  }
  if (step === 'selectMine') {
    guide('relocate')
    const upgrade = button('Улучшить<br>40 угля')
    upgrade.disabled = true
    return menu(
      'Шахта ★',
      upgrade,
      button('Перенести', () => move(id), 'green'),
    )
  }
  if (step === 'upgradeTile') {
    guide('upgradeAction')
    return menu('Шахта ★', button('Улучшить<br>40 угля', () => upgradeMine(id), 'green'))
  }
  const transfer = button('Перенести', () => move(id))
  if (!b) {
    const full = mines() >= tier() + 2
    const mine = full
      ? button(won && landCount() - cells.size === 1
        ? 'В разработке'
        : 'Шахта<br>Лимит ' + mines() + '/' + mines())
      : offer('Шахта', minePrice(), () => pick({ mine: 1 }))
    mine.disabled = full
    return menu(
      rich(id) ? 'Угольная жила ×2' : 'Свободный участок',
      mine,
      found.size === places.length
        ? button('Итоги', finish)
        : offer('Места', prices[found.size], () => collection(true)),
    )
  }
  if (!b.mine)
    return menu(
      places[b.place].name,
      button('Фото и факт', () => {
        cancel()
        story(b.place)
      }),
      transfer,
    )
  const upgrade = b.mine === 3
    ? button('Максимум')
    : offer('Улучшить', upgradePrice(b), () => upgradeMine(id))
  upgrade.disabled = b.mine === 3
  menu(
    'Шахта ' + '★'.repeat(b.mine) + ' · База ' + yieldOf(id, b.mine) + '/с',
    upgrade,
    transfer,
  )
}
function upgradeMine(id) {
  const b = cells.get(id)
  if (b.mine >= 3) return
  const cost = upgradePrice(b)
  tick()
  if (!check(id, cost)) return
  spent += cost
  money -= cost
  b.mine++
  cancel()
  resetHint()
  upgradeEffect(id, b.mine)
  play('upgrade')
  update()
  if (step === 'upgradeAction') afterUpgrade()
}
world.onpointermove = (e) => {
  const id = tile(e)
  hover = allowed(id) ? id : null
  world.style.cursor = hover === null ? 'default' : 'pointer'
}
world.onpointerleave = () => (hover = null)
world.onclick = (e) => {
  const id = tile(e)
  if (!allowed(id)) {
    if (step === 'free') {
      cancel()
      hideGuide()
    }
    return
  }
  if (choice) build(id)
  else if (step === 'free' && selected === id && !action.hidden) cancel()
  else inspect(id)
}
$('album').onclick = () => {
  cancel()
  collection(false)
}
function collection(shop) {
  if (found.size === 12 && shop) {
    finish()
    return
  }
  modal(
    shop
      ? 'Выбери место · ' + fmt(prices[found.size]) + ' угля'
      : 'Альбом · ' + found.size + ' из 12',
  )
  panel.insertAdjacentHTML(
    'beforeend',
    '<p>' +
      (shop
        ? 'Каждое новое место даёт +10% к базовой добыче и приближает расширение города.'
        : 'Открывай места и отмечай любимые сердечком для открытки.') +
      '</p>',
  )
  const grid = document.createElement('div')
  grid.className = 'grid'
  panel.append(grid)
  places.forEach((p, id) => {
    const open = found.has(id)
    const b = button(
      art(p.art) +
        '<span>' +
        (hearts.has(id) ? '♥ ' : open ? '✓ ' : '') +
        p.name +
        '</span>',
      () => {
        panel.close()
        if (open) {
          cancel()
          hideGuide()
          gallery(p, true)
        } else pick({ place: id })
      },
      open ? 'green' : shop && id === found.size ? 'nextPlace' : 'lock',
    )
    b.disabled = !open && (!shop || id !== found.size)
    grid.append(b)
  })
  paintIcons()
  if (found.size === 12) panel.append(button('Итоги и открытка', finish, 'green'))
}
function statistics() {
  const seconds = Math.floor((performance.now() - started) / 1000) + simulatedSeconds
  const duration = Math.floor(seconds / 60) + ' мин ' + seconds % 60 + ' с'
  const upgrades = [...cells.values()].reduce((sum, b) => sum + (b.mine || 1) - 1, 0)
  const total = manual + Math.floor(passive)
  return [
    ['Всего добыто угля', fmt(total)], ['Время до победы', duration],
    ['Вручную', fmt(manual)], ['Из шахт', fmt(passive)],
    ['Кликов по углю', fmt(clicks)], ['Потрачено угля', fmt(spent)],
    ['Шахт построено', mines()], ['Улучшений', upgrades],
    ['Переносов', moves], ['Доход в секунду', rate().toLocaleString('ru-RU')],
  ]
}
$('resultsButton').onclick = finish
function finish() {
  modal('Донбасс собран!')
  const stats = document.createElement('dl')
  stats.className = 'results'
  for (const [label, value] of result) {
    stats.insertAdjacentHTML('beforeend', '<div><dt>' + label + '</dt><dd>' + value + '</dd></div>')
  }
  panel.append(stats)
  const names = [...hearts].map((i) => places[i].name)
  panel.insertAdjacentHTML(
    'beforeend',
    '<p>12 из 12 мест · Уровень 5</p><p>' +
      (names.length
        ? '♥ ' + names.join(' · ')
        : 'Отметь любимые места в альбоме или сохрани весь город.') +
      '</p>',
  )
  panel.append(
    button('Сохранить PNG', postcard, 'green'),
    button('Альбом', () => collection(false)),
    button('В город', () => panel.close()),
  )
}
function postcard() {
  const pic = document.createElement('canvas')
  pic.width = 1300
  pic.height = 1330
  const g = pic.getContext('2d')
  drawCityPhoto(g)
  g.fillStyle = '#fff3d4'
  g.fillRect(0, 790, 1300, 540)
  g.fillStyle = '#20334b'
  g.textAlign = 'center'
  g.font = '46px Russo'
  g.strokeStyle = '#fff5d5'
  g.lineWidth = 7
  g.strokeText('Мой Донбасс  •  Уголь и розы', 650, 64)
  g.fillText('Мой Донбасс  •  Уголь и розы', 650, 64)
  g.font = '28px Russo'
  g.fillText(hearts.size ? 'Мои любимые места' : 'Моя коллекция', 650, 837)
  g.font = '23px Russo'
  ;[...(hearts.size ? hearts : found)].forEach((id, i) =>
    g.fillText(
      places[id].name,
      650 +
        430 *
          ((i % 3) -
            (Math.min(3, (hearts.size || 12) - 3 * Math.floor(i / 3)) - 1) /
              2),
      882 + 40 * Math.floor(i / 3),
      410,
    ),
  )
  g.fillStyle = '#20334b'
  g.fillRect(0, 1040, 1300, 290)
  result.forEach(([label, value], i) => {
    const x = 56 + (i % 2) * 640
    const y = 1090 + Math.floor(i / 2) * 50
    g.fillStyle = i < 2 ? '#ffda72' : '#fff3d4'
    g.textAlign = 'left'
    g.fillText(label, x, y)
    g.textAlign = 'right'
    g.fillText(value, x + 550, y)
  })
  const link = document.createElement('a')
  link.download = 'Мой Донбасс.png'
  link.href = pic.toDataURL()
  link.click()
}
function confetti() {
  if (reducedMotion.matches) return
  for (let i=0;i<60;i++) {
    const bit = particle(document.body,Math.random()*innerWidth,-18,'confetti',[
      {transform:'translateY(0)'}, {transform:'translate(32px,50vh)'},
      {transform:'translate(-16px,110vh)'},
    ], 1800 + Math.random()*1800)
    bit.style.color = ['#ff5954','#ffc843','#fefbec','#66dc67'][i%4]
  }
}
$('help').onclick = () => {
  modal('Как собрать Донбасс')
  panel.insertAdjacentHTML(
    'beforeend',
    '<p>Нажимай на уголь для добычи. Выбери пустой участок, чтобы построить шахту или открыть «Места». Шахты работают сами, а на жилах ×2 приносят вдвое больше. Нажми на шахту для улучшения до трёх звёзд.</p><p>Места открываются по порядку. После 2, 5, 8 и 12 открытий растут карта, сила клика и лимит шахт. Перенос бесплатный.</p><p>Выбери «Фото и факт» в меню здания, чтобы увидеть фото и добавить место в избранное. Собери 12 мест и скачай открытку из альбома.</p><p>Это миниатюра с архивными снимками. При перезагрузке игра начнётся заново.</p>',
  )
  panel.append(button('Продолжить', () => panel.close(), 'green'))
}
document.addEventListener('keydown', (e) => {
  if (step === 'free' && e.key === 'Escape' && !panel.open) {
    cancel()
    hideGuide()
  }
})
paintIcons()
update()
// Start only when the player has left the main menu.
function startGame() {
  if (gameStarted) return
  gameStarted = true
  started = last = performance.now()
  document.body.classList.remove('menu-pending')
  syncCitySound()
  hello()
  setTimeout(() => $('intro').remove(), 2100)
}
if (!$('main-menu')) startGame()
