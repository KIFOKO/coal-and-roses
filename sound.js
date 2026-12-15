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
