// Ключи совпадают с репликами в rosa.js, чтобы текст можно было менять в редакторе.
const lessonMoods = {
  dig: 'happy', balance: 'surprised', mineTile: 'neutral', firstMine: 'serious',
  cross: 'surprised', income: 'neutral', level: 'serious', save: 'curious',
  parkTile: 'happy', firstPark: 'neutral', vein: 'surprised', selectMine: 'curious',
  relocate: 'serious', destination: 'happy', saveUpgrade: 'neutral',
  upgradeTile: 'surprised', upgradeAction: 'serious', upgraded: 'happy',
  book: 'neutral', controls: 'curious', growth: 'surprised', postcard: 'happy',
}
const storyMoods = {
  'Парк кованых фигур': 'curious',
  'Донбасс Арена': 'surprised',
  'Донецкий ботанический сад': 'neutral',
  'Грин Плаза': 'curious',
  'Водонапорная башня': 'serious',
  'Музей Владимира Даля': 'curious',
  'Парк каменных баб': 'serious',
  'Деркульский конный завод': 'neutral',
  'Солёные озёра': 'surprised',
  'Меловые скалы': 'curious',
  'Памятник Артёму': 'serious',
  'Святогорская лавра': 'surprised',
}

const stillPortraits = matchMedia('(prefers-reduced-motion: reduce)')

function leavePortrait(img) {
  if (stillPortraits.matches || !img.offsetWidth) return
  // Карточку можно сразу закрыть или перерисовать, пока старый гид уходит.
  const frame = img.parentElement
  const rect = frame.getBoundingClientRect()
  const copy = frame.cloneNode(true)
  const sprite = copy.firstElementChild
  sprite.removeAttribute('id')
  sprite.alt = ''
  // Сохраняем наклон, высоту прыжка и положение при прерывании входа.
  const style = getComputedStyle(img)
  Object.assign(sprite.style, {
    animation: 'none', rotate: style.rotate, translate: style.translate,
    transform: style.transform, opacity: style.opacity,
  })
  Object.assign(copy.style, {
    position: 'fixed', zIndex: 5,
    left: rect.left + 'px', top: rect.top + 'px',
    width: rect.width + 'px', height: rect.height + 'px',
  })
  const menu = img.closest('#main-menu')
  const parent = menu || document.body
  parent.append(copy)
  const dx = menu ? innerWidth - rect.left : -rect.right
  const exit = sprite.animate([
    { translate: style.translate, opacity: style.opacity },
    { translate: dx + 'px', opacity: 0 },
  ], { duration: 300, easing: 'ease-in', fill: 'forwards' })
  exit.onfinish = () => copy.remove()
}

function showPortrait(img, slug, name, mood = 'neutral', delay = 0) {
  const entering = !img.dataset.person || !!img.closest('[hidden]')
  const changing = !entering && img.dataset.person !== slug
  if (!entering && !changing && img.dataset.mood === mood) return
  if (changing) leavePortrait(img)
  const hop = !entering && img.dataset.mood !== mood
  img.dataset.person = slug
  img.dataset.mood = mood
  img.alt = name
  img.src = 'assets/people/' + slug + '-' + mood + '.webp'
  if (stillPortraits.matches) return

  for (const animation of img.getAnimations()) {
    if (animation.id === 'hop' || (animation.id === 'slide' && (entering || changing)))
      animation.cancel()
  }
  if (entering || changing) {
    const from = img.closest('#main-menu') ? '75vw' : '-65vw'
    img.animate([{ translate: from, opacity: 0 }, { translate: '0px', opacity: 1 }],
      { id: 'slide', duration: 460, delay: changing ? 210 : delay, easing: 'ease-out', fill: 'backwards' })
  }
  if (hop) {
    img.animate([
      { transform: 'none', easing: 'ease-out' },
      { transform: 'translateY(-7%)', offset: .44, easing: 'ease-in' },
      { transform: 'none' },
    ], { id: 'hop', duration: 340, delay: changing ? 540 : 0 })
  }
}
