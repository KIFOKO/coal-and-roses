// Main menu is independent of game mechanics and works without network access.
(() => {
  const menu = document.getElementById('main-menu')
  const playButton = document.getElementById('menu-play')
  const about = document.getElementById('menu-about')
  const info = document.getElementById('menu-info')
  const fullscreen = document.getElementById('fullscreen-toggle')
  const icon = fullscreen.querySelector('path')
  // Delegate both switches to the original game controls; no second audio engine.
  let leaving = false
  const audioControls = [
    [document.getElementById('menu-sfx'), document.getElementById('sfx')],
    [document.getElementById('menu-music'), document.getElementById('sound')]
  ]
  if (typeof paused !== 'undefined') paused = true
  function attemptResumeAudio() {
    if (typeof audio !== 'undefined' && audio && audio.state === 'suspended') {
      audio.resume().catch(() => {})
    }
  }
  function syncTimer() {
    if (typeof last !== 'undefined') last = performance.now()
  }
  function beginGame() {
    document.body.classList.remove('menu-pending')
    if (typeof paused !== 'undefined') paused = false
    syncTimer()
    attemptResumeAudio()
  }
  function enableAudioByDefault() {
    const musicButton = audioControls[1][1]
    if (musicButton.getAttribute('aria-pressed') !== 'true') musicButton.click()
    attemptResumeAudio()
  }
  ;['pointerdown', 'keydown', 'touchstart'].forEach((eventName) => {
    document.addEventListener(eventName, attemptResumeAudio, { once: true, capture: true })
  })
  enableAudioByDefault()
  const observers = audioControls.map(([button, original]) => {
    function sync() {
      button.textContent = original.textContent.trim()
      button.setAttribute('aria-pressed', original.getAttribute('aria-pressed'))
      button.title = original.getAttribute('aria-label')
      button.setAttribute('aria-label', button.title)
    }
    button.addEventListener('click', () => {
      if (leaving) return
      original.click()
      sync()
    })
    sync()
    const observer = new MutationObserver(sync)
    observer.observe(original, {attributes: true, attributeFilter: ['aria-pressed', 'aria-label'], childList: true, characterData: true, subtree: true})
    if (!window.AudioContext) {
      button.disabled = true
      button.title = 'Звук недоступен в этом браузере'
      button.setAttribute('aria-label', button.title)
    }
    return observer
  })
  playButton.addEventListener('click', () => {
    if (leaving) return
    leaving = true
    playButton.disabled = true
    about.disabled = true
    audioControls.forEach(([button]) => { button.disabled = true })
    observers.forEach(observer => observer.disconnect())
    menu.classList.add('menu-leaving')
    // Existing confirmation sound; respects the original effects switch.
    try { play('open') } catch (error) { console.warn('Menu sound:', error) }
    beginGame()
    const delay = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 380
    setTimeout(() => menu.remove(), delay)
  })
  about.addEventListener('click', () => {
    info.hidden = !info.hidden
    about.setAttribute('aria-expanded', String(!info.hidden))
    about.textContent = info.hidden ? 'Об игре' : 'Свернуть'
  })
  fullscreen.addEventListener('click', async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch (error) {
      console.warn('Fullscreen unavailable:', error)
    }
  })
  function syncFullscreen() {
    const active = Boolean(document.fullscreenElement)
    fullscreen.setAttribute('aria-pressed', String(active))
    fullscreen.title = active ? 'Выйти из полноэкранного режима' : 'Полноэкранный режим'
    fullscreen.setAttribute('aria-label', fullscreen.title)
    icon.setAttribute('d', active ? 'M3 8h5V3 M21 8h-5V3 M16 21v-5h5 M8 21v-5H3' : 'M8 3H3v5 M16 3h5v5 M21 16v5h-5 M3 16v5h5')
  }
  document.addEventListener('fullscreenchange', syncFullscreen)
  if (!document.fullscreenEnabled) {
    fullscreen.disabled = true
    fullscreen.title = 'Полноэкранный режим недоступен в этом браузере'
    fullscreen.setAttribute('aria-label', fullscreen.title)
  } else syncFullscreen()
})()
