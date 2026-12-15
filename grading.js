// Одинаковые фильтры для сцены и экспорта. Нейтральный слой не требует фильтра.
const neutralGrade = { hue: 0, saturation: 100, light: 100, contrast: 100 }
let grade = structuredClone(defaultGrade)
let comparing = false
function colorFilter({hue,saturation,light,contrast}) {
  if (!hue && saturation===100 && light===100 && contrast===100) return 'none'
  return 'hue-rotate('+hue+'deg) saturate('+saturation+'%) brightness('+light+'%) contrast('+contrast+'%)'
}
function applyGrade() {
  $('backdrop').style.filter = colorFilter(grade.background)
  $('ground').style.filter = colorFilter(grade.tiles)
  world.style.filter = colorFilter(grade.buildings)
  for(const el of document.querySelectorAll('#main-menu, #fullscreen-toggle, header, aside, #resultsButton, #guide, #panel, #action, #placement, #skip, #help, #toast'))
    el.style.filter = colorFilter(grade.menu)
  for(const [id,key] of [['mist','fog'],['bloom','bloom'],['vignette','vignette']]) {
    $(id).hidden = !grade.scene[key]
    $(id).style.opacity = grade.scene[key]/100
  }
}
let lastBloom = -Infinity
function drawBloom(t) {
  const layer = $('bloom')
  if (layer.hidden || t-lastBloom<100) return
  lastBloom = t
  const g = layer.getContext('2d')
  g.clearRect(0,0,layer.width,layer.height)
  for(const source of [$('ground'),world])
    g.drawImage(source,0,0,layer.width,layer.height)
}

const inspector = document.createElement('section')
inspector.id = 'inspector'
inspector.hidden = true
inspector.innerHTML = `
  <div class="tools"><strong>Цвет и эффекты</strong>
    <button title="Переместить панель">⇄</button><button aria-label="Закрыть редактор">✕</button>
  </div>
  <div id="sliders"></div>
  <div class="tools"><button class="save">Сохранить</button><button>Сброс</button><button>До / после</button></div>
  <button id="exportGrade">Скачать profile.js</button>
  <small role="status">F2 · Настройки сохраняются в этом браузере</small>`
document.body.append(inspector)
const [dockGrade,closeGrade,saveGrade,resetGrade,compareGrade] = inspector.querySelectorAll('button')
const gradeStatus = inspector.querySelector('small')
const gradeKey = 'coal-and-roses.grade.v1'
let savedGrade
try { savedGrade = JSON.parse(localStorage.getItem(gradeKey)) } catch {}
const controls = []
const colorControls = [
  ['hue','Оттенок',-180,180,'°'], ['saturation','Насыщенность',0,200],
  ['light','Яркость',30,170], ['contrast','Контраст',30,170],
]
for (const [group,title] of Object.entries({
  scene:'Эффекты сцены',background:'Дальний план',tiles:'Тайлы и дороги',buildings:'Постройки',menu:'Интерфейс',
})) {
  const section = document.createElement('details')
  section.open = group==='scene'
  section.innerHTML = '<summary>'+title+'</summary>'
  $('sliders').append(section)
  const fields = group==='scene' ? [
    ['vignette','Виньетка',0,100], ['fog','Туман',0,100], ['bloom','Bloom',0,100],
  ] : colorControls
  for(const [key,name,min,max,suffix='%'] of fields) {
    const label = document.createElement('label')
    label.innerHTML = name+'<input type="range"><output></output>'
    section.append(label)
    const input = label.querySelector('input')
    input.min = min
    input.max = max
    input.id = group+'-'+key
    const saved = savedGrade?.[group]?.[key]
    if(Number.isFinite(saved) && saved>=min && saved<=max) grade[group][key] = saved
    const sync = () => {
      input.value = grade[group][key]
      label.lastChild.value = input.value+suffix
    }
    controls.push(sync)
    input.oninput = () => {
      grade[group][key] = input.valueAsNumber
      sync()
      applyGrade()
      gradeStatus.textContent = 'Изменения не сохранены'
    }
    sync()
  }
}
const shadowPanel = document.createElement('details')
shadowPanel.innerHTML = '<summary>Тени спрайтов</summary><select aria-label="Спрайт для тени" id="shadow-sprite"></select>'
$('sliders').append(shadowPanel)
const selector = $('shadow-sprite')
for (const n of [1,2,3]) selector.add(new Option('Шахта ' + '★'.repeat(n), 'mine'+n))
for (const p of places) selector.add(new Option(p.name,p.slug))
const syncShadows = []
for (const [field,title,min,max] of [
  ['x','Сдвиг X',-60,60], ['y','Сдвиг Y',-60,60], ['width','Ширина',10,160],
  ['height','Глубина',5,130], ['skew','Наклон',-100,100], ['opacity','Плотность',0,100],
]) {
  const label = document.createElement('label')
  label.innerHTML = title+'<input type="range"><output></output>'
  shadowPanel.append(label)
  const input = label.querySelector('input')
  input.id = 'shadow-'+field
  input.min = min
  input.max = max
  for (const [key,shadow] of Object.entries(grade.shadows)) {
    const value = savedGrade?.shadows?.[key]?.[field]
    if (Number.isFinite(value) && value>=min && value<=max) shadow[field] = value
  }
  const sync = () => {
    input.value = grade.shadows[selector.value][field]
    label.lastChild.value = input.value+'%'
  }
  input.oninput = () => {
    grade.shadows[selector.value][field] = input.valueAsNumber
    sync()
    gradeStatus.textContent = 'Изменения не сохранены'
  }
  syncShadows.push(sync)
  controls.push(sync)
  sync()
}
selector.onchange = () => syncShadows.forEach(sync=>sync())
applyGrade()
dockGrade.onclick = () => inspector.classList.toggle('right')
closeGrade.onclick = () => { inspector.hidden = true }
saveGrade.onclick = () => {
  try {
    localStorage.setItem(gradeKey, JSON.stringify(grade))
    gradeStatus.textContent = 'Сохранено в этом браузере'
  } catch { gradeStatus.textContent = 'Браузер запретил сохранение настроек' }
}
resetGrade.onclick = () => {
  grade = structuredClone(defaultGrade)
  controls.forEach(sync=>sync())
  applyGrade()
  gradeStatus.textContent = 'Исходные значения · нажмите «Сохранить» для записи'
}
function compareOriginal() {
  comparing = true
  const current = grade
  grade = {scene:{fog:0,vignette:0,bloom:0},background:neutralGrade,tiles:neutralGrade,buildings:neutralGrade,menu:neutralGrade}
  applyGrade()
  grade = current
}
compareGrade.title = 'Удерживайте, чтобы отключить эффекты'
compareGrade.onpointerdown = e => {
  compareGrade.setPointerCapture(e.pointerId)
  compareOriginal()
}
function endCompare() {
  comparing = false
  applyGrade()
}
compareGrade.onlostpointercapture = endCompare
compareGrade.onkeydown = e => { if(e.key===' ') compareOriginal() }
compareGrade.onkeyup = compareGrade.onblur = endCompare
document.addEventListener('keydown', e => {
  if (e.code==='F2' && !e.repeat) {
    e.preventDefault()
    inspector.hidden = !inspector.hidden
  }
})

// Сохраняем вид города без интерфейса и без зависимости от сетевых ресурсов.
function drawCityPhoto(g) {
  g.save()
  const w = Math.min(innerWidth,unit*(size()*2+.28),innerHeight*1300/790)
  const h = w*790/1300
  const x = Math.max(0,Math.min(innerWidth-w,cx-w/2))
  const y = Math.max(0,Math.min(innerHeight-h,cy-h/2))
  for(const layer of [$('backdrop'),$('ground'),world]) {
    g.filter = layer.style.filter
    g.drawImage(layer,x,y,w,h,0,0,1300,790)
    if(layer===$('backdrop')) {
      g.filter = 'none'
      g.fillStyle = 'rgba(190,217,225,'+grade.scene.fog/160+')'
      g.fillRect(0,0,1300,790)
    }
  }
  g.filter = 'none'
  const shade = g.createRadialGradient(650,395,260,650,395,790)
  shade.addColorStop(0,'transparent')
  shade.addColorStop(1,'rgba(9,28,50,'+grade.scene.vignette/100+')')
  g.fillStyle = shade
  g.fillRect(0,0,1300,790)
  g.restore()
}

$('exportGrade').onclick = () => {
  const link = document.createElement('a')
  link.download = 'profile.js'
  link.href = 'data:text/javascript;charset=utf-8,' + encodeURIComponent(
    'const defaultGrade = ' + JSON.stringify(grade, null, 2) + '\n',
  )
  link.click()
}
