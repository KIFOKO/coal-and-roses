const clips = {
  dig: ['impactMining_000', 'impactMining_001'],
  build: ['impactWood_medium_001'],
  upgrade: ['impactMetal_light_000'],
  open: ['confirmation_001'],
  select: ['select_002'],
  scroll: ['scroll_001'],
  error: ['error_001'],
}
const buffers = new Map()
const played = new Map()
let effectsEnabled = true,
  voices = 0,
  strike = 0
function play(kind) {
  if (!effectsEnabled || !window.AudioContext) return
  audio ??= new AudioContext()
  if (audio.state === 'suspended') audio.resume()
  const t = audio.currentTime
  // Эффекты оставляют запас громкости для мелодии даже при совпадении пиков.
  if (
    voices >= 4 ||
    t - (played.get(kind) ?? -1) < (kind === 'dig' ? 0.07 : 0.1)
  )
    return
  played.set(kind, t)
  const name = clips[kind][kind === 'dig' ? strike++ % 2 : 0]
  if (!buffers.has(name)) {
    const bytes = atob(samples[name])
    const buffer = audio.createBuffer(1, bytes.length / 2, 22050)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < data.length; i++) {
      const n = bytes.charCodeAt(2 * i) | (bytes.charCodeAt(2 * i + 1) << 8)
      data[i] = (n >= 32768 ? n - 65536 : n) / 32768
    }
    buffers.set(name, buffer)
  }
  const source = audio.createBufferSource()
  source.buffer = buffers.get(name)
  const gain = audio.createGain()
  gain.gain.value = kind === 'dig' ? 0.12 : 0.16
  if (kind === 'dig') source.playbackRate.value = 0.95 + Math.random() * 0.14
  source.connect(gain).connect(audio.destination)
  voices++
  source.onended = () => voices--
  source.start()
}
$('sfx').onclick = () => {
  effectsEnabled = !effectsEnabled
  $('sfx').textContent = effectsEnabled ? '🔊' : '🔇'
  $('sfx').ariaLabel = effectsEnabled ? 'Выключить эффекты' : 'Включить эффекты'
  $('sfx').setAttribute('aria-pressed', String(effectsEnabled))
  play('select')
}

// Уличный фон работает в том же AudioContext, но с отдельным регулятором.
let cityBus, cityNoise, cityTimer, cityLoop, citySize = -1
function cityTone(from, to, start, duration, volume, type = 'sine') {
  const osc = audio.createOscillator()
  const envelope = audio.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(from, start)
  osc.frequency.exponentialRampToValueAtTime(to, start + duration)
  envelope.gain.setValueAtTime(0, start)
  envelope.gain.linearRampToValueAtTime(volume, start + duration*.18)
  envelope.gain.exponentialRampToValueAtTime(.0001, start + duration)
  osc.connect(envelope).connect(cityBus)
  osc.start(start)
  osc.stop(start + duration)
}
function streetSound() {
  const t = audio.currentTime
  if (citySize < 2 || Math.random() < .35) {
    // Короткие птичьи трели.
    const pitch = 1550 + Math.random()*850
    cityTone(pitch, pitch*1.6, t, .19, .045)
    cityTone(pitch*1.4, pitch, t+.24, .24, .035)
  } else {
    // Шорох шин с панорамированием и спадом частоты мотора при проезде.
    const pass = audio.createBufferSource()
    const band = audio.createBiquadFilter()
    const pan = audio.createStereoPanner()
    const level = audio.createGain()
    const dir = Math.random() < .5 ? 1 : -1
    pass.buffer = cityNoise
    pass.loop = true
    band.type = 'bandpass'
    band.frequency.value = 550 + Math.random()*350
    pan.pan.setValueAtTime(-.85*dir,t)
    pan.pan.linearRampToValueAtTime(.85*dir,t+3.6)
    level.gain.setValueAtTime(0,t)
    level.gain.linearRampToValueAtTime(.23,t+1.5)
    level.gain.exponentialRampToValueAtTime(.001,t+3.6)
    pass.connect(band).connect(level).connect(pan).connect(cityBus)
    pass.start(t)
    pass.stop(t+3.6)
    cityTone(127,78,t+.55,2.9,.064,'triangle')
    if (citySize >= 7 && Math.random() < .22) {
      for (const hz of [398,493]) cityTone(hz,hz-12,t+1,.32,.034,'triangle')
    }
  }
  cityTimer = setTimeout(streetSound, (5200 + Math.random()*3500)/(1+citySize*.14))
}
function syncCitySound() {
  const enabled = $('city-sound').ariaPressed === 'true'
  const size = enabled && gameStarted && !document.hidden ? cells.size : -1
  if (size === citySize) return
  citySize = size
  clearTimeout(cityTimer)
  if (size < 0) {
    cityBus.gain.setTargetAtTime(0,audio.currentTime,.025)
    cityLoop.stop(audio.currentTime+.2)
    cityLoop = null
    return
  }
  if (!cityBus) {
    cityBus = audio.createGain()
    cityBus.gain.value = 0
    cityBus.connect(audio.destination)
    cityNoise = audio.createBuffer(1,audio.sampleRate*2,audio.sampleRate)
    const samples = cityNoise.getChannelData(0)
    for (let i=0;i<samples.length;i++) samples[i] = Math.random()*2-1
  }
  if (!cityLoop) {
    cityLoop = audio.createBufferSource()
    const low = audio.createBiquadFilter()
    cityLoop.buffer = cityNoise
    cityLoop.loop = true
    low.frequency.value = 240
    const volume = audio.createGain()
    volume.gain.value = .19
    cityLoop.connect(low).connect(volume).connect(cityBus)
    cityLoop.start()
  }
  cityBus.gain.setTargetAtTime(.25+size*.03,audio.currentTime,.22)
  streetSound()
}
$('city-sound').disabled = !window.AudioContext
$('city-sound').onclick = () => {
  if (!window.AudioContext) return
  audio ??= new AudioContext()
  audio.resume()
  const button = $('city-sound')
  const on = button.ariaPressed !== 'true'
  button.ariaPressed = String(on)
  button.title = button.ariaLabel = (on ? 'Выключить' : 'Включить') + ' звуки города'
  syncCitySound()
}
document.addEventListener('visibilitychange',syncCitySound)
