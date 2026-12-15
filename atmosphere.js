// Visual enhancement only. No calls into game state, tutorial or economy.
(() => {
  const scene = document.getElementById('ambient-scene')
  const menu = document.getElementById('main-menu')
  const companion = menu.querySelector('.menu-companion')
  const portrait = document.getElementById('menu-rosa-button')
  const guide = document.getElementById('guide')
  const girl = document.getElementById('girl')
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const random = (min, max) => min + Math.random() * (max - min)
  function item(name, style) {
    const node = document.createElement('span')
    node.className = name
    node.style.cssText = style
    scene.append(node)
  }
  function buildAtmosphere() {
    scene.replaceChildren()
    if (motion.matches) return
    const compact = innerWidth < 820
    for (let i = 0; i < (compact ? 15 : 27); i++) {
      item('ambient-glint', `left:${random(4,96)}%;top:${random(31,91)}%;--size:${random(9,29)}px;--period:${random(3,7)}s;--delay:-${random(0,7)}s`)
    }
    for (let i = 0; !gameStarted && i < (compact ? 9 : 15); i++) {
      item('ambient-leaf', `left:${random(2,96)}%;--size:${Math.round(random(32,47))}px;--drift:${random(-105,105)}px;--period:${random(10,17)}s;--delay:-${random(0,17)}s`)
    }
    for (let i = 0; i < 2; i++) {
      item('ambient-cloud', `--y:${2+i*4}%;--period:${55+i*17}s;--delay:-${21+i*25}s`)

    }
  }
  buildAtmosphere()
  motion.addEventListener('change', buildAtmosphere)
  $('menu-play').addEventListener('click', () => {
    scene.querySelectorAll('.ambient-leaf').forEach(leaf => leaf.remove())
  })
  const greetings = [
    $('rosa-greeting').textContent,
    'Как звучит город? Включи фон кнопкой с домами.',
    'В Луганске есть музей Даля. Заглянем?',
    'Какие краски понадобятся для меловых скал?',
    'Собери 12 мест и сохрани город на открытке!',
  ]
  const expressions = ['curious', 'neutral', 'curious', 'surprised', 'happy']
  const menuImage = portrait.querySelector('img')
  showPortrait(menuImage, narrators[0][2], narrators[0][0], expressions[0])
  let phrase = 0
  function sparkle(rect, parent) {
    if (motion.matches) return
    for (let i=0;i<5;i++) {
      const bit=document.createElement('span')
      bit.className='rosa-spark'; bit.setAttribute('aria-hidden','true')
      bit.style.cssText=`left:${rect.left+rect.width*random(.13,.9)}px;top:${rect.top+rect.height*random(.08,.7)}px;--dx:${random(-24,24)}px;animation-delay:${i*45}ms`
      parent.append(bit)
      setTimeout(()=>bit.remove(),1100)
    }
  }
  portrait.addEventListener('click', () => {
    phrase=(phrase+1)%greetings.length
    const [name,,slug] = narrators[phrase]
    showPortrait(menuImage, slug, name, expressions[phrase])
    portrait.querySelector('.rosa-name').firstChild.textContent = name+' '
    document.getElementById('rosa-greeting').textContent=greetings[phrase]
    sparkle(portrait.getBoundingClientRect(),menu)
  })
  let frame=0, x=0, y=0, current=null
  function clearNear() { if(current) current.classList.remove('rosa-near'); current=null }
  document.addEventListener('pointermove', e => {
    if(e.pointerType==='touch') return
    x=e.clientX; y=e.clientY
    if(frame) return
    frame=requestAnimationFrame(()=>{
      frame=0
      const inMenu=menu.isConnected && !menu.classList.contains('menu-leaving')
      const target=inMenu ? portrait : girl
      const host=inMenu ? companion : guide
      const r=target.getBoundingClientRect()
      const near=r.width>0 && r.height>0 && !host.hidden && x>=r.left-26 && x<=r.right+26 && y>=r.top-26 && y<=r.bottom+26
      if(!near) { clearNear(); return }
      if(current===host) return
      clearNear(); current=host; host.classList.add('rosa-near')
      sparkle(r,inMenu?menu:document.body)
    })
  }, {passive:true})
  document.addEventListener('pointerleave',clearNear)
  window.addEventListener('blur',clearNear)
})()
