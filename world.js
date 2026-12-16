const $ = (id) => document.getElementById(id)
const world = $('world'),
  ctx = world.getContext('2d')
const sheet = new Image()
const mineSprites = mineImages.map(src => {
  const image = new Image()
  image.src = src
  return image
})
const tiles = new Map()
const slab = new Image()
slab.onload = () => {
  tiles.clear()
  groundKey = null
}
slab.src = slabURL
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
let c = ctx, unit, cx, cy, mapCenter, storyCenter, lastFrame = 0
let emerging = [], growthStart = -2000, camera, origin
function expand(previous) {
  emerging = island.slice(previous, landCount())
  if (!emerging.length) return
  growthStart = performance.now()
  camera = {unit, origin}
  layout()
  camera.targetUnit = unit
  camera.targetOrigin = origin
}
function reveal(id, t) {
  const i = emerging.indexOf(id)
  if (i < 0 || reducedMotion.matches) return 1
  return Math.min(1, Math.max(0, (t - growthStart - 105 * i) / 680))
}
const mobile = () => innerWidth <= 820
const bottomPanel = () => mobile() && innerHeight > 510
function point(x, y) {
  return [cx + (x - y) * unit, origin + ((x + y) * unit) / 2]
}
function coords(id) {
  return point(id % 7, Math.floor(id / 7))
}
// Приближаем только слои карты, не меняя раскладку города и открытки.
function enableMapZoom() {
  const style = document.body.style
  let zoom = 1, distance = 0, timer
  function reset() {
    clearTimeout(timer)
    distance = 0
    zoom = 1
    style.removeProperty('--map-zoom')
  }
  function focus(x, y) {
    style.setProperty('--map-focus', x + 'px ' + y + 'px')
  }
  function magnify(value) {
    zoom = Math.min(3, Math.max(1, value))
    style.setProperty('--map-zoom', zoom)
  }
  world.addEventListener('wheel', e => {
    if (!gameStarted || !e.deltaY || distance) return
    e.preventDefault()
    if (zoom === 1) focus(e.clientX, e.clientY)
    const delta = e.deltaY * (e.deltaMode ? 32 : 1)
    magnify(zoom * Math.exp(-delta * (e.ctrlKey ? .012 : .003)))
    clearTimeout(timer)
    timer = setTimeout(reset, 350)
  }, { passive: false })

  function pinch(e) {
    const [a, b] = e.targetTouches
    if (!b) return
    e.preventDefault()
    const span = Math.hypot(a.clientX-b.clientX, a.clientY-b.clientY)
    if (!distance) {
      clearTimeout(timer)
      focus((a.clientX+b.clientX)/2, (a.clientY+b.clientY)/2)
      distance = Math.max(1, span)
      hover = null
    }
    magnify(1.7 * span / distance)
  }
  world.addEventListener('touchstart', pinch, { passive: false })
  world.addEventListener('touchmove', pinch, { passive: false })
  world.addEventListener('touchend', e => {
    if (distance && e.targetTouches.length < 2) {
      e.preventDefault()
      reset()
    }
  }, { passive: false })
  world.addEventListener('touchcancel', reset)
  window.addEventListener('blur', reset)
  window.addEventListener('resize', reset)
}
enableMapZoom()

function tile(e) {
  const bounds = world.getBoundingClientRect()
  const x = ((e.clientX - bounds.left) * world.width / bounds.width - cx) / unit,
    y = ((e.clientY - bounds.top) * world.height / bounds.height - origin) / unit
  const i = Math.round(y + x / 2),
    j = Math.round(y - x / 2)
  return i >= 0 && j >= 0 && i < size() && j < size() && available(i + j * 7)
    ? i + j * 7
    : null
}
function resize() {
  groundKey = landscapeKey = null
  for (const layer of [$('backdrop'), $('ground'), world]) {
    layer.width = innerWidth
    layer.height = innerHeight
  }
  $('bloom').width = Math.ceil(innerWidth / 5)
  $('bloom').height = Math.ceil(innerHeight / 5)
  camera = null
  tiles.clear()
  layout()
}
function layout() {
  const w = innerWidth,
    h = innerHeight
  const side = bottomPanel()
    ? 0
    : document.querySelector('aside').offsetWidth
  const guideWidth = mobile() ? 0 : Math.min(338, Math.max(210,w*.2)) + w*.017 + 12
  mapCenter = Math.round((w - side) / 2)
  storyCenter = Math.round((w - side + guideWidth) / 2)
  cx = $('snapshot').hidden ? mapCenter : storyCenter
  cy = Math.round(bottomPanel() ? h * 0.37 : h * 0.556)
  unit = Math.floor(
    Math.min(
      (w - side - guideWidth - 14) / (Math.min(4,size()) * 2 + 0.12),
      (mobile() ? h * 0.46 : h * 0.76) / (size() + 0.48),
      mobile() ? w * 0.16 : w * 0.105,
    ),
  )
  origin = cy - ((size() - 1) * unit) / 2
}
function poly(color, ...pts) {
  c.fillStyle = color
  c.beginPath()
  for (let i = 0; i < pts.length; i += 2)
    c.lineTo(Math.round(pts[i]), Math.round(pts[i + 1]))
  c.closePath()
  c.fill()
}
function rect(color, x, y, w, h) {
  c.fillStyle = color
  c.fillRect(Math.round(x), Math.round(y), Math.ceil(w), Math.ceil(h))
}
function diamond(x, y, r, color) {
  poly(color, x - r, y, x, y - r / 2, x + r, y, x, y + r / 2)
}
function sprite(id, x, y, width) {
  const s = sheet.width / 4
  c.drawImage(
    sheet,
    (id % 4) * s + 3,
    Math.floor(id / 4) * s + 3,
    s - 6,
    s - 6,
    x - width / 2,
    y - width,
    width,
    width,
  )
}
// Объёмный плюс в цветах кнопок. Рисуется в текстуре участка 324×260.
function plotPlus(x, y) {
  function layer(offset, reach, half, radius, color) {
    c.fillStyle = color
    c.beginPath()
    c.roundRect(x - reach, y + offset - half, 2 * reach, 2 * half, radius)
    c.roundRect(x - half, y + offset - reach, 2 * half, 2 * reach, radius)
    c.fill()
  }
  layer(5, 28, 12, 6, '#243449')
  layer(0, 28, 12, 6, '#243449')
  layer(4, 23, 7, 3, '#db953b')
  layer(-1, 23, 7, 3, '#fff3bb')
  layer(0, 22, 6, 3, '#ffbf38')
}
// Текстура каждой клетки постоянна при росте острова и смене масштаба.
function tileImage(id, clean = false) {
  const building = cells.get(id)
  const paved = building && (building.mine || !places[building.place].natural)
  const surface = paved ? 'slab' : building ? 'natural' : clean ? 'plain' : 'plot'
  const cached = tiles.get(id)
  if (cached && cached.surface === surface) return cached.image
  const image = document.createElement('canvas')
  const unit = 160
  image.width = 324
  image.height = 260
  const previous = c
  c = image.getContext('2d')
  const x = 162, y = 124, v = rich(id)
  // У плитки с мощением срезаем травинки за дальним краем бордюра.
  if (paved) {
    c.beginPath()
    c.moveTo(x-unit,y)
    c.lineTo(x,y-unit/2)
    c.lineTo(x+unit,y)
    c.lineTo(x+unit,image.height)
    c.lineTo(x-unit,image.height)
    c.clip()
  }
  // Травяная основа закрывает просветы по пиксельному краю тайла.
  grassTile(c,x,y,unit,v && !building && !clean)
  const plain = !building && (!v || clean)
  if (plain) {
    // В первом кадре уже есть растения. Центр ромба — (128, 160).
    c.imageSmoothingEnabled = false
    c.drawImage(sheet, 3, 3, 256, 256, x-192, y-240, 384, 384)
    c.imageSmoothingEnabled = true
  }
  if (paved && slab.naturalWidth) {
    c.drawImage(slab, x-unit, y-unit/2, unit*2, unit)
  } else if (!building) {
    if (!plain) {
      plant(c,id%6,x-66,y+19,56)
      plant(c,9+id%3,x+69,y+20,36)
      plant(c,6+id%3,x+43,y+30,22)
      for (const [u,w,s] of [[-.12,-.07,.17],[0,-.08,.24],[.12,-.07,.15]])
        sprite(14, x + u*unit, y + w*unit, s*unit)
    }
    if (!clean) plotPlus(x, y - (v ? 9 : 2))
  }
  c = previous
  tiles.set(id, {surface, image})
  return image
}
function terrain(t, clean = false) {
  const row = id => id % 7 + Math.floor(id / 7)
  const ids = island.slice(0, landCount()).sort((a,b) => row(a) - row(b))
  for (const id of ids) {
    const [x,y] = coords(id)
    const p = reveal(id,t)
    if (!p) continue
    const lift = (1-p)**3 * .58 - Math.sin(Math.PI*p) * .075
    const scale = unit * (1 - .25 * (1-p)**2)
    c.globalAlpha = Math.min(1, p * 1.8)
    c.drawImage(tileImage(id, clean), x - scale*162/160, y + lift*unit - scale*124/160,
      scale*324/160, scale*260/160)
    if (p < 1) {
      c.globalAlpha = .5 * Math.sin(Math.PI*p)
      diamond(x, y + lift*unit, scale*.97, '#fff493')
    }
    c.globalAlpha = 1
  }
  const edges = []
  const degree = new Map()
  for (const id of ids) {
    const [x,y] = coords(id)
    for (const dir of [-1,1]) {
      const neighbor = id + (dir === 1 ? 1 : 7)
      if (!available(neighbor)) continue
      // Номер вершины совпадает с ID клетки над её нижним углом.
      const end = id - (dir === 1 ? 7 : 1)
      const opacity = Math.min(reveal(id,t), reveal(neighbor,t)) ** 3
      if (!opacity) continue
      edges.push({x, y:y+unit/2, dir, opacity, start:id, end})
      for (const v of [id,end]) degree.set(v,(degree.get(v) || 0)+1)
    }
  }
  // Одинаковая сетка для всех слоёв. Асфальт перекрывает бортики на стыках.
  for (const [half,dy,color] of [
    [.087,-.021,'#f8ead2'], [.078,-.007,'#393c4a'], [.061,.008,'#626877'],
  ]) {
    for (const edge of edges) {
      const left = degree.get(edge.start) > 1 ? -half : 0
      const right = degree.get(edge.end) > 1 ? 1+half : 1
      stripe(edge,left,right,-half,half,dy,color)
    }
  }
  for (const edge of edges) {
    for (let i=0;i<5;i++) {
      const p = .21 + i*.145
      stripe(edge,p-.036,p+.036,-.009,.009,.008,'#ffecbc')
    }
    for (const [v,p] of [[edge.start,.114],[edge.end,.886]]) {
      if (degree.get(v) < 3) continue
      stripe(edge,p-.01,p+.01,-.05,.05,.008,'#f8f2df')
    }
  }
  c.globalAlpha = 1
}
// Прямоугольник в координатах дороги. u идёт вдоль, v — поперёк.
function stripe({x,y,dir,opacity},a,b,l,r,dy,color) {
  c.globalAlpha = opacity
  const corner = (u,v) => [x + dir*(u+v)*unit, y + ((v-u)/2+dy)*unit]
  c.fillStyle = color
  c.beginPath()
  c.moveTo(...corner(a,l))
  c.lineTo(...corner(a,r))
  c.lineTo(...corner(b,r))
  c.lineTo(...corner(b,l))
  c.closePath()
  c.fill()
}
function label(x, y, t, col = '#ffdc54', min = 12) {
  c.font = Math.max(min, Math.min(18, unit * 0.17)) + 'px Russo, sans-serif'
  c.textAlign = 'center'
  c.lineJoin = 'round'
  c.lineWidth = unit < 70 ? 2.5 : 4
  c.strokeStyle = '#233449'
  c.strokeText(t, x, y)
  c.fillStyle = col
  c.fillText(t, x, y)
}
function traffic(t) {
  for (let k = 0; k < found.size; k++) {
    let a = (t / (5100 + (k % 4) * 950) + k * 0.731) % 2
    if (a > 1) a = 2 - a
    let p = 0.5 + (k % (size() - 1)),
      q = a * (size() - 0.35) - 0.325
    const id = Math.floor(p) + 7 * Math.round(q)
    const edge = k % 2 ? id : Math.round(q) + 7 * Math.floor(p)
    const other = edge + (k % 2 ? 1 : 7)
    if (!available(edge) || !available(other) || reveal(other,lastFrame)<1) continue
    const [x, y] = k % 2 ? point(p, q) : point(q, p)
    c.save()
    c.translate(x, y)
    c.scale(((k % 2 ? -1 : 1) * unit) / 115, unit / 115)
    diamond(0, 0, 12, '#273748')
    for (let j = -8; j <= 8; j += 2) {
      rect(
        ['#ff4838', '#fff5dc', '#ffbd23', '#36b9ed'][k % 4],
        j,
        j / 2 - 6,
        3,
        7,
      )
      if (Math.abs(j) < 6) rect('#214359', j, j / 2 - 9, 3, 5)
    }
    rect('#ffedb9', -3, -10, 7, 3)
    rect('#142831', -6, -3, 4, 4)
    rect('#142831', 4, 2, 4, 4)
    c.restore()
  }
}
// Центр основания и сторона кадра в пикселях исходного листа.
// При экспорте тайл шириной 320 пикселей был уменьшен в 1,5 раза.
function frame(x, y, side, zoom = 1) {
  return { x: x/side, y: y/side, scale: zoom*side*1.5/320 }
}
const buildingFrames = {
  mine1: frame(66,104,132),
  mine2: frame(61,103,132),
  mine3: frame(67,107,134),
  park: frame(54,78,110,1.06),
  arena: frame(72,82,144),
  garden: frame(82,83,168,.76),
  plaza: frame(77,123,154),
  tower: frame(64,116,128),
  dahl: frame(60,68,120),
  statues: frame(53,57,110,1.17),
  derkul: frame(72,75,154,.77),
  lakes: frame(85,74,168,.72),
  chalk: frame(79,86,152,.86),
  artem: frame(68,120,136),
  lavra: frame(72,114,144),
}
function buildingKey(b) {
  return b.mine ? 'mine'+b.mine : places[b.place].slug
}
function buildingWidth(b) {
  return 2 * unit * buildingFrames[buildingKey(b)].scale
}
const silhouettes = new Map()
function building(b, x, y, w = buildingWidth(b)) {
  const key = buildingKey(b)
  const { x: ax, y: ay } = buildingFrames[key]
  const image = b.mine ? mineSprites[b.mine - 1] : sheet
  if (!image.naturalWidth) return
  const art = b.mine ? 0 : places[b.place].art
  const side = sheet.width / 4
  const source = image === sheet
    ? [art%4*side+3, Math.floor(art/4)*side+3, side-6, side-6]
    : [0,0,image.width,image.height]
  const shadow = grade.shadows[key]
  if (shadow.opacity && !comparing) {
    // Маска берётся из альфа-канала самого спрайта и создаётся только один раз.
    if (!silhouettes.has(key)) {
      const mask = document.createElement('canvas')
      mask.width = mask.height = 160
      const g = mask.getContext('2d')
      g.drawImage(image,...source,0,0,160,160)
      g.globalCompositeOperation = 'source-in'
      g.fillStyle = '#162037'
      g.fillRect(0,0,160,160)
      silhouettes.set(key,mask)
    }
    c.save()
    c.globalAlpha *= shadow.opacity/100
    c.translate(x+w*shadow.x/100, y+w*shadow.y/100)
    c.transform(shadow.width/100,0,-shadow.skew/100,shadow.height/100,0,0)
    c.drawImage(silhouettes.get(key),-ax*w,-ay*w,w,w)
    c.restore()
  }
  c.drawImage(image,...source,x-ax*w,y-ay*w,w,w)
}

function birds(time) {
  if (!gameStarted || reducedMotion.matches) return
  const right = 2*mapCenter
  const height = bottomPanel() ? innerHeight*.76 : innerHeight
  const px = mobile() ? 1 : 2
  for (let side=0;side<2;side++) {
    const cycle = time/12500 + side*.53
    const p = (cycle%1)*1.3
    if (p>1) continue
    const count = Math.floor(cycle+side)%2 ? 1 : 4
    for (let i=0;i<count;i++) {
      const dx = (i%2 ? -1 : 1)*Math.ceil(i/2)*14
      const x = (side ? right : 0) + (side ? -1 : 1)*
        (right*(.105+.052*Math.sin(6*p)) + dx*px)
      const y = height*(1.08-p*1.22) + (Math.ceil(i/2)*12+3*Math.sin(p*18+i))*px
      const lift = [0,-1,-2,-1,0,1,1,0][Math.floor(time/90+i*1.7)%8]
      rect('#243448',x-2*px,y,5*px,3*px)
      rect('#fff4ce',x-px,y,3*px,2*px)
      for (const sign of [-1,1]) {
        for(let j=1;j<=3;j++) {
          const wx = x+sign*(1+j*2)*px
          const wy = y+Math.round(j*lift*.7)*px
          rect('#203344',wx-px,wy,3*px,2*px)
          if (j<3) rect('#eaf9ff',wx-px,wy,3*px,px)
        }
      }
    }
  }
}
let sceneTime = 0, groundKey
function draw(t) {
  requestAnimationFrame(draw)
  if (t - lastFrame < 39) return
  // Освобождаем место под рассказ гида. При выборе клетки камера неподвижна.
  if (selected === null) {
    const target = $('snapshot').hidden ? mapCenter : storyCenter
    const blend = reducedMotion.matches ? 1 : Math.min(1, (t - lastFrame) / 120)
    cx = Math.abs(target - cx) < 1 ? target : cx + (target - cx) * blend
  }
  if (!paused) sceneTime += t - lastFrame
  lastFrame = t
  if (camera) {
    const p = reducedMotion.matches ? 1 : Math.min(1, Math.max(0,(t-growthStart)/530))
    const blend = p*p*(3-2*p)
    unit = camera.unit + (camera.targetUnit-camera.unit)*blend
    origin = camera.origin + (camera.targetOrigin-camera.origin)*blend
    if (!action.hidden) positionMenu()
    if (p === 1) camera = null
  }
  landscape()
  // После подъёма клеток земля статична до стройки, переноса или сдвига камеры.
  const key = landscapeKey + ':' + [...cells.keys()].join(',')
  if (groundKey !== key) {
    c = $('ground').getContext('2d')
    c.clearRect(0, 0, innerWidth, innerHeight)
    terrain(t)
    revealFrontTrees(c)
    c = ctx
    groundKey = emerging.every(id => reveal(id,t) === 1) ? key : null
  }
  c.clearRect(0, 0, innerWidth, innerHeight)
  birds(sceneTime)
  traffic(sceneTime)
  const mineLabels = []
  for (let row = 0; row < 2 * size() - 1; row++)
    for (let i = 0; i < size(); i++) {
      let j = row - i
      if (j < 0 || j >= size()) continue
      let id = i + j * 7,
        [x, y] = point(i, j),
        b = cells.get(id)
      if (!available(id) || reveal(id,t) < .75) continue
      if (step !== 'free' && allowed(id)) {
        const radius = unit * (0.85 + 0.04 * Math.sin(sceneTime / 230))
        diamond(x, y, radius, '#fff49999')
        const offset = b ? buildingWidth(b) * buildingFrames[buildingKey(b)].y + 12 : unit * .55
        label(x, y - offset + Math.sin(sceneTime / 230) * 5, '▼')
      }
      if (id === hover || id === selected) {
        diamond(x, y, unit * 0.9, '#fffaba99')
        diamond(x, y, unit * 0.84, '#ffb12255')
        if (choice && !b) {
          c.globalAlpha = 0.65
          building(choice, x, y - .025*unit)
          c.globalAlpha = 1
        }
      }
      if (!b) {
        if (rich(id)) label(x, y + unit * 0.29, '×2')
        continue
      }
      let w = buildingWidth(b)
      if (lastBuild === id && t - builtAt < 450)
        w *=
          Math.max(0.01, Math.min(1, (t - builtAt) / 230)) +
          0.09 * Math.sin(((t - builtAt) / 450) * Math.PI)
      building(b, x, y - .025*unit, w)
      if (b.mine) {
        const stars = '★'.repeat(b.mine) + '☆'.repeat(3-b.mine)
        // Высокая постройка на следующей диагонали может закрыть подпись.
        const lower = cells.has(id+8) ? .135 : .285
        mineLabels.push([x, y + lower*unit, stars + (rich(id) ? ' ×2' : '')])
        if (b.mine === 3) {
          for (let i=0;i<4;i++) {
            const p = (sceneTime/1700 + i*.25) % 1
            const r = Math.sin(p*Math.PI)*unit*.045
            const sx = x + Math.sin(i*4+id)*w*.45, sy = y - w*p*.85
            rect('#ffcf35',sx-r,sy-1,r*2,3)
            rect('#fff',sx-1,sy-r,3,r*2)
          }
        }
        if (b.mine !== 2) continue
        let a = sceneTime / 370
        c.save()
        const { x: ax, y: ay } = buildingFrames.mine2
        c.translate(x + w * (.49 - ax), y - .025*unit + w * (.2 - ay))
        c.rotate(a)
        for (let m = 0; m < 3; m++) {
          c.rotate(Math.PI / 3)
          rect('#ffbb48', -0.04 * w, -1, 0.08 * w, 2)
        }
        c.restore()
      }
    }
  for (const [x,y,text] of mineLabels) label(x,y,text,'#ffdc54',9)
  drawBloom(t)
}
document.addEventListener('DOMContentLoaded', async () => {
  sheet.src = SHEET_URL
  await Promise.all([sheet.decode(), terrainSheet.decode(), ...mineSprites.map(image => image.decode())])
  resize()
  requestAnimationFrame(draw)
})
window.addEventListener('resize', resize)
