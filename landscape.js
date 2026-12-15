// Неактивная земля лежит на одну высоту бортика ниже города.
// Варианты рисуем один раз в локальных координатах ромба.
const scenery = new Map()
function sceneryTile(variant) {
  if (scenery.has(variant)) return scenery.get(variant)
  const image = document.createElement('canvas')
  image.width = 260
  image.height = 210
  const previous = c
  c = image.getContext('2d')
  c.translate(130, 130)
  let seed = 3751 + variant * 893
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
  const grass = ['#48694e','#527251','#486d58','#577655','#4b7151']
  diamond(0, 0, 130, '#334f44')
  diamond(0, -2, 126, grass[variant % grass.length])
  for (let i = 0; i < 80; i++) {
    const a = random() - .5, b = random() - .5
    rect(i % 3 ? '#294d3f55' : '#bbcf7844', (a-b)*117, (a+b)*58-2, 3+random()*6, 2)
  }
  function heap(x,y,w,h) {
    diamond(x+w*.24,y,w*1.1,'#213e3977')
    poly('#3b4243',x-w,y,x-w*.12,y-h,x+w*.14,y-h,x+w,y,x,y+w*.36)
    poly('#78705a',x-w,y,x-w*.12,y-h,x+w*.05,y-h,x-w*.28,y+w*.23)
    poly('#57554d',x-w*.28,y+w*.23,x+w*.05,y-h,x+w*.36,y+w*.23,x,y+w*.36)
    for (let i=0;i<32;i++) {
      const t = random()
      rect(i%3 ? '#252f354f' : '#ccb48555',x+(random()-.5)*t*w*1.5,y-h+t*h,3+t*4,2)
    }
  }
  function pine(x,y,k) {
    diamond(x+5,y,14*k,'#243f36')
    rect('#463836',x-2,y-14*k,4,14*k)
    for (let j=0;j<3;j++) {
      const r=(14-j*2)*k, base=y-(6+j*10)*k
      poly('#183f38',x-r,base,x,base-r*2,x+r,base,x,base+4)
      poly('#43805a',x-r,base,x,base-r*2,x-2,base-2)
    }
  }
  const kind = variant % 8
  if (kind === 0 || kind === 5) {
    heap(23,-13,46,43)
    heap(-18,6,56,kind ? 55 : 75)
  } else if (kind === 3) {
    for (const [r,color] of [[69,'#778462'],[63,'#304f4c'],[59,'#376666'],[48,'#407478']])
      diamond(-7,-3,r,color)
    for(let i=0;i<9;i++) rect('#86abab',random()*45-37,random()*20-14,4+random()*9,1)
  } else if (kind === 6) {
    for(let j=0;j<6;j++) {
      const x=-67+j*14, y=4-j*7
      poly('#8d844e',x,y,x+62,y+31,x+73,y+26,x+11,y-5)
      poly('#696b42',x,y,x+62,y+31,x+65,y+30,x+3,y-1)
    }
  }
  for(let i=0;i<9;i++) {
    const x=random()*150-75, y=(random()-.5)*(100-Math.abs(x))
    if (kind===3 && Math.abs(x+7)+2*Math.abs(y+3)<70) continue
    if (kind===6) continue
    diamond(x,y,5+random()*6,'#354e40')
    diamond(x-2,y-3,5,i%2 ? '#7e856b' : '#637b48')
  }
  // Сохраняем прозрачный силуэт отдельно от земли и терриконов.
  const trees = document.createElement('canvas')
  trees.width = image.width
  trees.height = image.height
  const base = c
  c = trees.getContext('2d')
  c.translate(130,130)
  const count = [2,8,5,3,12,2,2,4][kind]
  for(let i=0;i<count;i++) {
    const y = (i/count-.5)*65
    const limit = 103-2*Math.abs(y)
    const x = [0,3,5,6].includes(kind)
      ? (i%2 ? 1 : -1)*(limit-6) : (random()*2-1)*limit
    const k=.48+random()*.72
    if(kind===1 || random()<.48) pine(x,y,k)
    else tree(x,y,k)
  }
  base.drawImage(trees,-130,-130)
  c = previous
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
  for(const [trees,x,y,w,h] of frontTrees) ground.drawImage(trees,x,y,w,h)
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
  const base = origin + unit*.31
  const first = Math.floor(-2*base/unit)-2
  const end = Math.ceil(2*(innerHeight-base)/unit)+3
  for(let row=first;row<=end;row++) {
    const y = base+row*unit/2
    const start = Math.floor((row-cx/unit)/2)
    for(let i=start; ;i++) {
      const x = cx+(2*i-row)*unit
      if(x>innerWidth+unit) break
      let hash = Math.imul(i,73856093)^Math.imul(row-i,19349663)
      hash = Math.imul(hash ^ (hash>>>16), 0x45d9f3b)
      const {image,trees} = sceneryTile((hash>>>12)%40)
      const scale = unit/128
      const left = x-130*scale, top = y-130*scale
      g.drawImage(image,left,top,260*scale,210*scale)
      const j = row-i
      if (!cityAt(i,j) && (cityAt(i-1,j) || cityAt(i,j-1) || cityAt(i-1,j-1)))
        frontTrees.push([trees,left,top,260*scale,210*scale])
    }
  }
}
