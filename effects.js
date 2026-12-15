function particle(parent, x, y, cls, frames, duration, delay = 0) {
  const bit = document.createElement('span')
  bit.className = cls
  bit.style.left = x + 'px'
  bit.style.top = y + 'px'
  parent.append(bit)
  bit.animate(frames, { duration, delay, fill: 'both' }).onfinish = () =>
    bit.remove()
  return bit
}
function burst() {
  const r = $('dig').getBoundingClientRect()
  const coal = $('dig').querySelector('i')
  const angle = (Math.random()<.5 ? -1 : 1) * (6 + Math.random()*17)
  coal.getAnimations().forEach(a => a.cancel())
  if (reducedMotion.matches) return
  coal.animate([
    {transform:'scale(.84) rotate('+angle+'deg)'},
    {transform:'scale(1.05) rotate('+(-angle*.25)+'deg)'},
    {transform:'none'}
  ], 230)
  for (let i = 0; i < 7; i++) {
    const spin = (Math.random()<.5 ? -1 : 1) * (110 + Math.random()*300)
    const a = i * 0.9 + Math.random() * 0.5
    const x = Math.cos(a) * r.width * 0.8
    const y = Math.sin(a) * r.width * 0.7
    particle(
      document.body,
      r.x + r.width / 2,
      r.y + r.height / 2,
      'chip',
      [
        { transform: 'scale(.5)' },
        { transform: `translate(${x}px,${y - 38}px) rotate(${spin*.5}deg)` },
        {
          transform: `translate(${x * 1.3}px,${y + 22}px) rotate(${spin}deg)`,
          opacity: 0,
        },
      ],
      460 + Math.random() * 160,
    )
  }
}
// Число одновременно падающих угольков зависит от количества шахт.
const rainDensity = [0, 1, 3, 6, 11, 18, 28]
setInterval(() => {
  if (paused || reducedMotion.matches || document.hidden) return
  const rain = $('rain')
  const limit = rainDensity[mines()]
  if (rain.childElementCount >= limit) return
  const diameter = Math.round((mobile() ? 26 : 34) + Math.random() * 18)
  const x = Math.random() * (rain.clientWidth - diameter)
  const drop = particle(
    rain,
    x,
    -diameter,
    'chip',
    [
      { transform: 'rotate(0)' },
      { transform: `translateY(${rain.clientHeight + diameter}px) rotate(300deg)` },
    ],
    Math.max(900, rain.clientHeight * 3) + Math.random() * 650,
  )
  drop.style.width = drop.style.height = diameter + 'px'
}, 50)

function shortage(id, amount) {
  const [x, y] = coords(id)
  const stack = document.querySelectorAll('.shortage').length % 5
  const bit = particle(
    document.body,
    Math.max(90, Math.min(innerWidth - 90, x)),
    Math.max(105, y - unit * 0.55 - stack * 27),
    'shortage',
    [
      { transform: 'translate(-50%,0) scale(.8)' },
      { transform: 'translate(-50%,-12px)', offset: 0.15 },
      { opacity: 1, offset: 0.55 },
      { transform: 'translate(-50%,-92px)', opacity: 0 },
    ],
    1450,
  )
  bit.textContent = 'Не хватает ' + fmt(amount) + ' угля'
}

// Одна покупка заполняет часть шкалы. На границе уровня сначала показываем полную шкалу.
let flight = 0
function award(id, previousTier) {
  const token = ++flight
  const [x, y] = coords(id)
  const track = $('bar').parentElement.getBoundingClientRect()
  const levelUp = tier() !== previousTier
  const end = levelUp ? 100 : progressWidth()
  for (let i = 0; i < 12; i++) {
    const frames = []
    for (let j = 0; j <= 10; j++) {
      const angle = i * 2.4 + j * 0.6
      const radius = Math.min(j / 4, 1) * unit * 0.55
      const dx = Math.cos(angle) * radius
      const dy = Math.sin(angle) * radius * 0.4 - unit * (0.2 + j * 0.064)
      frames.push({
        transform: `translate(${dx}px,${dy}px) rotate(${j * 18}deg)`,
        offset: j * 0.055,
      })
    }
    frames.push({
      transform: `translate(${track.left + (track.width * end) / 100 - x}px,${track.top + 6 - y}px) scale(.4)`,
      opacity: 0.4,
    })
    particle(document.body, x, y, 'spark', frames, 920, i * 26)
  }
  setTimeout(() => {
    if (flight !== token) return
    $('bar').style.width = end + '%'
    $('xp').animate([{ filter: 'brightness(1.6)' }, { filter: 'none' }], 520)
  }, 820)
  setTimeout(() => {
    if (flight !== token) return
    flight = 0
    if (levelUp) {
      $('bar').style.transition = 'none'
      $('bar').style.width = progressWidth() + '%'
      requestAnimationFrame(() =>
        requestAnimationFrame(() => ($('bar').style.transition = '')),
      )
    }
    update()
  }, 1500)
}

function upgradeEffect(id, stars) {
  const [x,y] = coords(id)
  const max = stars === 3
  const count = max ? 36 : 15
  lastBuild = id
  builtAt = performance.now()
  if (reducedMotion.matches) return
  const ring = particle(document.body,x,y,'wave',[
    { transform:'translate(-50%,-50%) scale(.2)', opacity:1 },
    { transform:'translate(-50%,-50%) scale(1.35)', opacity:0 }
  ], max ? 960 : 680)
  ring.style.width = unit*2 + 'px'
  for (let i=0;i<count;i++) {
    const angle = i*2*Math.PI/count
    const radius = unit * (.5+Math.random()*.55) * (max ? 1.45 : .88)
    const dx = radius*Math.cos(angle), dy = radius*Math.sin(angle)*.65
    const star = particle(document.body,x,y-unit*.35,'glint',[
      { transform:'scale(0)' },
      { transform:'translate('+dx+'px,'+(dy-unit*.35)+'px) scale(1)', offset:.55 },
      { transform:'translate('+dx*1.25+'px,'+(dy-unit*.58)+'px) scale(.3)', opacity:0 }
    ], max ? 1160 : 810, Math.random()*220)
    star.textContent = max && i%3===0 ? '★' : '✦'
    if (max && i%2) star.style.color = '#7effff'
  }
}
