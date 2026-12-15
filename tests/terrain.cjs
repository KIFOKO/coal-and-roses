const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const { pathToFileURL } = require('node:url')

;(async () => {
  const browser = await chromium.launch()
  try {
    const page = await browser.newPage({offline:true})
    await page.goto(pathToFileURL('index.html').href)
    await page.waitForFunction(() => groundKey)
    const errors = await page.evaluate(() => {
      const errors = []
      // Проверяем и дальний фон, чтобы масштабирование не добавляло озёр и терриконов.
      let heaps = 0, lakes = 0
      for (let i=-32;i<=32;i++) for (let j=-32;j<=32;j++) {
        const variant = sceneryVariant(i,j)
        if (variant===plainGround) continue
        const kind = variant%8
        if (kind===0 || kind===5) heaps++
        if (kind===3) lakes++
        if ([0,3,5].includes(kind) && island.some(id=>id%7===i && Math.floor(id/7)===j))
          errors.push({occupied:[i,j]})
      }
      if (heaps!==4 || lakes!==6) errors.push({heaps,lakes})
      const pixels = image => image.getContext('2d').getImageData(0,0,image.width,image.height).data
      const grass = pixels(sceneryTile(plainGround).image)
      for (let n=0;n<40;n++) {
        if ([3,6].includes(n%8)) {
          const tile = pixels(sceneryTile(n).image)
          let interior = false
          for (let i=0;i<grass.length;i+=4) {
            if (grass[i]===tile[i] && grass[i+1]===tile[i+1] && grass[i+2]===tile[i+2]) continue
            const x = (i/4)%264-132, y = Math.floor(i/4/264)-132
            if (Math.abs(x)+2*Math.abs(y)>=122) {
              errors.push({variant:n,border:[x,y]})
              break
            }
            interior = true
          }
          if (!interior) errors.push({variant:n,empty:true})
        }
        const {trees} = sceneryTile(n)
        const alpha = trees.getContext('2d').getImageData(0,0,264,224).data
        // Расстояние от кроны до обеих верхних сторон ромба с учётом высоты стенки.
        for (let i=3;i<alpha.length;i+=4) {
          if (!alpha[i]) continue
          const pixel = Math.floor(i/4)
          const x = pixel%trees.width-132, y = Math.floor(pixel/trees.width)-132
          if (Math.abs(x)-2*y > 128*(1+2*ledge)) {
            errors.push({variant:n,x,y})
            break
          }
        }
      }
      const canvas = document.createElement('canvas')
      canvas.width = canvas.height = 512
      const g = canvas.getContext('2d')
      // Проверяем стыки без фоновой заливки, в том числе во время движения камеры.
      for (const r of [36,51.25,99,142.75]) {
        g.clearRect(0,0,512,512)
        const scale = r/128
        for (let row=-2;row<=2;row++) {
          for (let i=-1;i<=1;i++) {
            const j = row-i
            if (Math.abs(j)>1) continue
            const {image} = sceneryTile(3*(i+1)+j+1)
            g.drawImage(image,256.3+(i-j)*r-132*scale,256.7+row*r/2-132*scale,
              264*scale,224*scale)
          }
        }
        const data = g.getImageData(0,0,512,512).data
        let min = 255
        for (let y=-Math.ceil(r/2);y<=Math.ceil(r/2);y++)
          for (let x=-Math.ceil(r);x<=Math.ceil(r);x++)
            min = Math.min(min,data[((256+y)*512+256+x)*4+3])
        if (min<250) errors.push({r,min})
      }
      // Под линией стыка ещё видны пиксели бортика. Проверяем, что маска
      // убирает их по всему силуэту кроны с обеих сторон.
      unit = 128
      const trees = sceneryTile(7).trees
      const canopy = pixels(trees)
      frontTrees.length = 0
      frontTrees.push([trees,0,0,264,224])
      g.fillRect(0,0,264,224)
      revealFrontTrees(g)
      const masked = g.getImageData(0,0,264,224).data
      for (const sign of [-1,1]) {
        let covered = 0
        for (let x=10;x<90;x++) {
          const y = Math.floor(132-64+x/2)+2
          const i = (264*y+132+sign*x)*4+3
          if (canopy[i]<250) continue
          covered++
          if (masked[i]>5) errors.push({cut:sign*x,y})
        }
        if (!covered) errors.push({missingCanopy:sign})
      }
      // Один участок, крест из пяти и полный город дают открытые и закрытые
      // соседние клетки по всем четырём направлениям.
      for (let count=0;count<=16;count++) {
        if (count) cells.set(8,{mine:1})
        if (count>=2) {
          found.add(0)
          for (const id of island.slice(0,count)) cells.set(id,{mine:1})
        }
        for (const radius of [37,81.5,118]) {
          unit = radius
          cx = 620.3
          origin = 94.7
          landscape()
          const ground = $('ground')
          c = ground.getContext('2d')
          c.clearRect(0,0,ground.width,ground.height)
          terrain(performance.now())
          revealFrontTrees(c)
          const data = c.getImageData(0,0,ground.width,ground.height).data
          c = ctx
          for (const id of island.slice(0,landCount())) {
            const [x,y] = coords(id)
            for (const dx of [-1,1]) for (const dy of [-1,1]) {
              const neighbor = id + (dx===dy ? dx : 7*dy)
              const inset = available(neighbor) ? 0 : 4
              for (let k=1;k<20;k++) {
                const px = Math.floor(x+dx*(radius-inset)*k/20)
                const py = Math.floor(y+dy*(radius-inset)*(1-k/20)/2)
                const alpha = data[(py*ground.width+px)*4+3]
                if (alpha<245) {
                  errors.push({count,radius,id,dx,dy,k,alpha})
                  break
                }
              }
            }
          }
        }
      }
      return errors
    })
    assert.deepEqual(errors,[])
    console.log('Кроны и стыки ландшафта проверены')
  } finally { await browser.close() }
})()
