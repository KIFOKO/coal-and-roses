// Координаты кадров в исходном листе 2336 × 1752. Первая ячейка ряда полей пустая.
const terrainSheet = new Image()
terrainSheet.src = terrainURL
const plants = [
  [128,396,136,177], [497,350,174,223], [854,294,244,282],
  [1303,411,118,162], [1660,350,178,223], [2037,292,211,284],
  [126,687,150,110], [508,680,156,120], [890,668,164,132],
  [1275,675,170,130], [1650,653,200,154], [2060,651,163,156],
]
function plant(g, index, x, y, height) {
  const frame = plants[index]
  const width = height * frame[2] / frame[3]
  g.drawImage(terrainSheet,...frame,x-width/2,y-height,width,height)
}

const ledge = .19
function grassTile(g,x,y,r,rich) {
  // У обоих кадров центр поверхности на высоте 125, боковые углы на ±231.
  g.drawImage(terrainSheet,rich ? 640 : 56,0,472,292,
    x-r*236/231,y-r*125/231,r*472/231,r*292/231)
}

// Поверх травы кладём только внутреннюю часть кадра, без земляных стенок.
function terrainDetail(g,kind,column,random) {
  const heap = kind === 0 || kind === 5
  const center = kind === 6 ? [1168,1947][column%2] : [389,1168,1947][column]
  const layer = document.createElement('canvas')
  layer.width = 216
  layer.height = 144
  const detail = layer.getContext('2d')
  detail.translate(108,80)
  if (heap) {
    detail.drawImage(terrainSheet,center-245,877,490,291,-102,-71,204,121)
  } else {
    const centerY = kind === 3 ? 1307 : 1600
    detail.drawImage(terrainSheet,center-214,centerY-107,428,214,-108,-54,216,108)
  }

  // Скругляем углы основания и смешиваем слои ступеньками по 3 пикселя.
  // У террикона оставляем исходный силуэт вершины.
  detail.globalCompositeOperation = 'destination-out'
  for (let y=-81;y<64;y+=3) {
    for (let x=-108;x<108;x+=3) {
      const dx = Math.abs(x+1.5)
      const dy = 2*(y+1.5)
      const depth = heap ? Math.max(0,dy) : Math.abs(dy)
      const distance = .5*(dx+depth+Math.hypot(dx,depth))
      const edge = 84 + (random()-.5)*15
      detail.globalAlpha = Math.max(0,Math.min(1,(distance-edge)/15+.5))
      detail.fillRect(x,y,3,3)
    }
  }
  g.save()
  if (heap) g.globalAlpha = .78
  g.drawImage(layer,-108,-80)
  g.restore()
}

const plainGround = 40
// Координаты за пределами всех этапов расширения города.
// Значение — вариант тайла (остаток от деления на 8 задаёт тип).
const landmarks = new Map([
  ['-2,1',0], ['2,-1',8], ['1,4',16], ['4,4',5],
  ['-1,-1',3], ['-1,2',11], ['1,-2',19], ['4,0',27], ['2,4',35], ['5,2',19],
])
const commonKinds = [1,2,4,7,6,2,-1,-1]
function sceneryVariant(i,j) {
  const landmark = landmarks.get(i+','+j)
  if (landmark !== undefined) return landmark
  let hash = Math.imul(i,73856093)^Math.imul(j,19349663)
  hash = Math.imul(hash ^ (hash>>>16), 0x45d9f3b)
  const kind = commonKinds[(hash>>>12)%commonKinds.length]
  return kind < 0 ? plainGround : kind + 8*((hash>>>15)%5)
}
const scenery = new Map()
function sceneryTile(variant) {
  if (scenery.has(variant)) return scenery.get(variant)
  const image = document.createElement('canvas')
  image.width = 264
  image.height = 224
  const g = image.getContext('2d')
  g.translate(132,132)
  const kind = variant === plainGround ? -1 : variant % 8
  const column = Math.floor(variant/8)%3
  // Берём только верхнюю грань. Небольшой припуск закрывает шов при дробном масштабе.
  g.save()
  g.beginPath()
  g.moveTo(-132,0)
  g.lineTo(0,-66)
  g.lineTo(132,0)
  g.lineTo(0,66)
  g.closePath()
  g.clip()
  g.fillStyle = '#719e58'
  g.fillRect(-132,-66,264,132)
  grassTile(g,0,0,141,false)
  g.restore()
  let seed = 3751 + variant * 893
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
  if ([0,3,5,6].includes(kind)) terrainDetail(g,kind,column,random)

  const trees = document.createElement('canvas')
  trees.width = image.width
  trees.height = image.height
  const canopy = trees.getContext('2d')
  canopy.translate(132,132)
  if ([1,2,4,7].includes(kind)) {
    // Кроны могут заходить на переднюю стенку, но не на площадку города.
    for (const [x,y] of [[0,-23],[-57,0],[56,1],[-20,18],[27,27]]) {
      const index = kind === 1 ? 3 : kind === 7 ? 0 : random()<.5 ? 0 : 3
      const height = 61 + random()*16 - Math.abs(x)*.34 + y
      plant(canopy,index+Math.floor(random()*3),x,y,height)
    }
    for (const x of [-61,0,58])
      plant(canopy,6+Math.floor(random()*6),x,43-Math.abs(x)*.35,18+random()*11)
  }
  g.drawImage(trees,-132,-132)
  // Сжимаем диапазон яркости вокруг общего серо-зелёного тона фона.
  const tint = [19,26,29]
  const pixels = g.getImageData(0,0,image.width,image.height)
  const data = pixels.data
  for (let i=0;i<data.length;i+=4) {
    const gray = .21*data[i]+.72*data[i+1]+.07*data[i+2]
    for (let k=0;k<3;k++) data[i+k] = tint[k]+.11*gray+.36*data[i+k]
  }
  g.putImageData(pixels,0,0)
  const tile = {image,trees}
  scenery.set(variant,tile)
  return tile
}

const frontTrees = []
// Координаты фона выходят за границы города. Не допускаем совпадения ID разных рядов.
function cityAt(i,j) {
  return i>=0 && j>=0 && i<size() && j<size() && available(i+7*j)
}
function revealFrontTrees(ground) {
  // Открываем уже нарисованные кроны перед бортиком с их исходными туманом и цветом.
  ground.save()
  ground.globalCompositeOperation = 'destination-out'
  for (const [trees,x,y,w,h] of frontTrees) {
    // Пропускаем всю крону через стык с задним соседом, включая низ бортика.
    // Ограничиваем маску только у ближних рёбер, где может начаться
    // приподнятая площадка следующего ряда.
    const center = x+w/2
    const front = y+w/2-unit*ledge
    ground.save()
    ground.beginPath()
    ground.moveTo(center-unit,y)
    ground.lineTo(center+unit,y)
    ground.lineTo(center+unit,front)
    ground.lineTo(center,front+unit/2)
    ground.lineTo(center-unit,front)
    ground.closePath()
    ground.clip()
    ground.drawImage(trees,x,y,w,h)
    ground.restore()
  }
  ground.restore()
}

let landscapeKey
function landscape() {
  const key = [cx,origin,unit,innerWidth,innerHeight,landCount()].join(',')
  if (key === landscapeKey || !unit) return
  landscapeKey = key
  frontTrees.length = 0
  const g = $('backdrop').getContext('2d')
  g.fillStyle = '#354e45'
  g.fillRect(0,0,innerWidth,innerHeight)
  const base = origin + unit*ledge
  const first = Math.floor(-2*base/unit)-2
  const end = Math.ceil(2*(innerHeight-base)/unit)+3
  for(let row=first;row<=end;row++) {
    const y = base+row*unit/2
    const start = Math.floor((row-cx/unit)/2)
    for(let i=start; ;i++) {
      const x = cx+(2*i-row)*unit
      if(x>innerWidth+unit) break
      const j = row-i
      const active = cityAt(i,j)
      const {image,trees} = sceneryTile(active ? plainGround : sceneryVariant(i,j))
      const scale = unit/128
      const left = x-132*scale, top = y-132*scale
      g.drawImage(image,left,top,264*scale,224*scale)
      if (!active && (cityAt(i-1,j) || cityAt(i,j-1) || cityAt(i-1,j-1)))
        frontTrees.push([trees,left,top,264*scale,224*scale])
    }
  }
}
