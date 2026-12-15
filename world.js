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
function tile(e) {
  const x = (e.clientX - cx) / unit,
    y = (e.clientY - origin) / unit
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
function tree(x, y, k, active = false) {
  c.save()
  c.translate(x, y)
  c.scale(k, k)
  diamond(4, 0, 13, active ? '#61963b' : '#2d5442')
  rect('#473c34', -2, -13, 5, 15)
  rect('#785438', -2, -8, 2, 8)
  for (let [a, b, r, col] of [
    [0, -17, 13, active ? '#327438' : '#183f38'],
    [-4, -23, 10, active ? '#327438' : '#183f38'],
    [-2, -20, 11, active ? '#429738' : '#265743'],
    [-4, -24, 8, active ? '#6cb833' : '#326b50'],
    [-6, -27, 5, active ? '#a7dd43' : '#43805a'],
    [6, -17, 5, active ? '#80cb38' : '#32684c'],
    [-10, -16, 3, active ? '#84ce3f' : '#417756'],
  ]) {
    rect(col, a - r, b - r * 0.58, r * 2, r * 1.16)
    rect(col, a - r * 0.6, b - r, 1.2 * r, r * 2)
  }
  rect(active ? '#e2f57a' : '#59895e', -9, -30, 5, 3)
  c.restore()
}
function starterTile(x, y, unit, paved) {
  for (const [depth, color] of [
    [0.31, '#293e34'],
    [0.27, '#633f2c'],
    [0.22, '#ac6037'],
    [0.14, '#dc944a'],
    [0.07, paved ? '#61606a' : '#528237'],
    [0, paved ? '#afa9a4' : '#e5e996'],
    [-0.025, paved ? '#afa9a4' : '#a7d955'],
  ]) {
    diamond(x, y + depth * unit, unit * (depth < 0 ? 0.96 : 1), color)
  }
}
// Текстура каждой клетки постоянна при росте острова и смене масштаба.
function tileImage(id) {
  const building = cells.get(id)
  const paved = building && (building.mine || !places[building.place].natural)
  const surface = paved ? 'slab' : building ? 'natural' : 'plot'
  const cached = tiles.get(id)
  if (cached && cached.surface === surface) return cached.image
  const image = document.createElement('canvas')
  const unit = 160
  image.width = 324
  image.height = 260
  const previous = c
  c = image.getContext('2d')
  const x = 162, y = 124, v = rich(id)
  let seed = 92 + id * 139
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  starterTile(x, y, unit, paved)
  if (paved) {
    if (slab.naturalWidth) c.drawImage(slab, x-unit, y-unit/2-5, unit*2, unit)
  } else {
    meadow(x, y, unit, v && !building, !building, rand)
  }
  c = previous
  tiles.set(id, {surface, image})
  return image
}
function meadow(x, y, unit, v, vacant, rand) {
  if (v) {
    diamond(x, y, unit * 0.87, '#59865d')
    diamond(x, y, unit * 0.83, '#75c993')
  }
  for (let f = 0; f < 125; f++) {
    let a = (rand() - 0.5) * 0.81,
      b = (rand() - 0.5) * 0.81
    let X = x + (a - b) * unit,
      Y = y + ((a + b) * unit) / 2,
      p = Math.max(1, unit / 55)
    rect(
      v
        ? f % 2
          ? '#4eaf86'
          : '#94db90'
        : ['#88c841', '#bce759', '#99cd3b', '#cae961'][f % 4],
      X,
      Y,
      2 * p,
      p,
    )
    if (f % 9 === 1) {
      rect('#569739', X, Y, p, p * 2)
      rect(['#fff9c9', '#ff9040', '#fff271'][f % 3], X, Y, p * 1.6, p * 1.6)
    }
  }
  if (!vacant) return
  // Даже у самых крупных крон остаётся просвет до бордюра и значка.
  for (const side of [-1,1]) {
    const k = rand()
    if (k > .17) tree(x + side*unit*(.39+k*.07), y + unit*.105, unit*(.005+k*.003), true)
  }
  if (v) {
    for (const [u,w,s] of [[-.12,-.07,.17],[0,-.08,.24],[.12,-.07,.15]])
      sprite(14, x + u*unit, y + w*unit, s*unit)
  }
  for (const [reach,half,color] of [[26,10,'#121522'],[21,5,'#fff']]) {
    rect(color,x-reach,y-half,reach*2,half*2)
    rect(color,x-half,y-reach,half*2,reach*2)
  }
}
function terrain(t) {
  const row = id => id % 7 + Math.floor(id / 7)
  const ids = island.slice(0, landCount()).sort((a,b) => row(a) - row(b))
  for (const id of ids) {
    const [x,y] = coords(id)
    const p = reveal(id,t)
    if (!p) continue
    const lift = (1-p)**3 * .58 - Math.sin(Math.PI*p) * .075
    const scale = unit * (1 - .25 * (1-p)**2)
    c.globalAlpha = Math.min(1, p * 1.8)
    c.drawImage(tileImage(id), x - scale*162/160, y + lift*unit - scale*124/160,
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
// Точка опоры в долях кадра спрайта, отсчёт от левого верхнего угла.
// Центр основания разный у плоских мест, башен и шахт.
const anchors = {
  mine1: [.5,.82], mine2: [.5,.81], mine3: [.5,.81],
  park: [.5,.745], arena: [.5,.77], garden: [.5,.79],
  plaza: [.5,.835], tower: [.5,.927], dahl: [.5,.772],
  statues: [.5,.772], derkul: [.5,.773], lakes: [.5,.753],
  chalk: [.5,.8], artem: [.5,.923], lavra: [.5,.806],
}
const silhouettes = new Map()
function building(b, x, y, w) {
  const key = b.mine ? 'mine'+b.mine : places[b.place].slug
  const [ax,ay] = anchors[key]
  const image = b.mine === 1 ? mineSprites[0] : b.mine === 3 ? mineSprites[1] : sheet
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
  if (t - lastFrame < 39 || !sheet.naturalWidth) return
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
        label(x, y - unit * (b ? 1 : 0.55) + Math.sin(sceneTime / 230) * 5, '▼')
      }
      if (id === hover || id === selected) {
        diamond(x, y, unit * 0.9, '#fffaba99')
        diamond(x, y, unit * 0.84, '#ffb12255')
        if (choice && !b) {
          c.globalAlpha = 0.65
          building(choice, x, y - .025*unit, unit)
          c.globalAlpha = 1
        }
      }
      if (!b) {
        if (rich(id)) label(x, y + unit * 0.29, '×2')
        continue
      }
      let w = unit * (b.mine ? 0.91 + b.mine * 0.064 : 1.04)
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
        c.translate(x + w * 0.02, y - .025*unit - w * .67)
        c.rotate(a)
        for (let m = 0; m < 3; m++) {
          c.rotate(Math.PI / 3)
          rect('#ffbb48', -0.072 * w, -1, 0.144 * w, 2)
        }
        c.restore()
      }
    }
  for (const [x,y,text] of mineLabels) label(x,y,text,'#ffdc54',9)
  drawBloom(t)
}
sheet.onload = () => {
  resize()
  requestAnimationFrame(draw)
}
document.addEventListener('DOMContentLoaded', () => { sheet.src = SHEET_URL })
window.addEventListener('resize', resize)
