let chapterShown = false
const roseCount = () => 'Розы ' + completedStops.size + '/' + route.length

const roseButtons = routeIds.map(id => {
  const p = places[id]
  const control = document.createElement('button')
  control.type = 'button'
  control.id = 'rose-' + p.slug
  control.innerHTML = '<i data-art="15" aria-hidden="true"></i>'
  control.onclick = () => {
    if (step !== 'free') return
    cancel()
    hideGuide()
    if (found.has(id)) gallery(p, true)
    else toast(id === found.size ? p.name + ' · ' + prices[id] + ' угля' :
      p.name + ' откроется после «' + places[id-1].name + '»')
  }
  $('bouquet').append(control)
  return control
})

function syncRoses() {
  const label = $('rose-label')
  if (label.textContent !== roseCount()) label.textContent = roseCount()
  roseButtons.forEach((b,index) => {
    const id = routeIds[index], p = places[id]
    const earned = completedStops.has(p.slug)
    const available = found.has(id)
    const title = p.name + ' · ' + (earned ? 'Роза получена' :
      available ? 'Выполнить задание' : 'Как открыть место')
    if (b.title !== title) {
      b.title = title
      b.setAttribute('aria-label',title)
      b.classList.toggle('earned',earned)
      b.classList.toggle('ready',available && !earned)
    }
    b.disabled = step !== 'free'
  })
}

function nextStop() {
  return routeIds.find(i => found.has(i) && !completedStops.has(places[i].slug))
}

function routePanel() {
  const box = document.createElement('section')
  box.className = 'route'
  box.innerHTML = '<strong>Три встречи в Донецке · ' + roseCount() + '</strong>'
  const row = document.createElement('div')
  for (const id of routeIds) {
    const p = places[id], done = completedStops.has(p.slug)
    const b = button(art(p.art) + '<b>' + p.name + '</b><small>' +
      (done ? '🌹 Роза получена' : found.has(id) ? '◇ Осталось задание' :
        id === found.size ? 'Построй за ' + prices[id] + ' угля' : 'После «' + places[id-1].name + '»') +
      '</small>', () => gallery(p, true), done ? 'earned' : '')
    b.disabled = !found.has(id)
    b.dataset.stop = p.slug
    row.append(b)
  }
  box.append(row)
  if (routeDone()) box.append(button('Донецк пройден · Открытка', chapter, 'green'))
  panel.append(box)
}

// Один экземпляр на открытие галереи. Смена фотографии не перемешивает ответы.
function challenge(p, currentPhoto, controls, refresh) {
  const task = tasks[p.slug]
  const box = document.createElement('section')
  box.className = 'challenge'
  let attempts = 0
  const later = button('Позже', () => panel.close())
  function success(first) {
    box.innerHTML = '<strong>🌹 Роза получена · ' + completedStops.size + '/3</strong><p>' + task.fact + '</p>'
    later.remove()
    if (first) {
      play('open')
      box.classList.add('reward')
    }
    if (routeDone()) {
      box.append(button(chapterShown ? 'Открытка Донецка' : 'Завершить прогулку', chapter, 'green'))
    } else {
      box.append(button('Продолжить', () => panel.close(), 'green'))
    }
    if (first) box.querySelector('button').focus()
  }
  const feedback = document.createElement('p')
  feedback.role = 'status'
  function answer(key) {
    if (!found.has(places.indexOf(p)) || completedStops.has(p.slug)) return
    if (task.answer !== key) {
      feedback.textContent = ++attempts > 1 ? task.clue : task.hint
      play('error')
      return
    }
    completedStops.add(p.slug)
    resetHint()
    update()
    refresh()
    success(true)
  }
  if (completedStops.has(p.slug)) success(false)
  else {
    controls.append(later)
    const question = document.createElement('p')
    question.className = 'question'
    highlight(question, task.question, task.focus)
    box.append(question)
    const options = document.createElement('div')
    if (task.options) {
      const keys = Object.keys(task.options)
      for (let i=keys.length-1;i>0;i--) {
        const j = Math.floor(Math.random()*(i+1))
        ;[keys[i],keys[j]] = [keys[j],keys[i]]
      }
      for (const key of keys) options.append(button(task.options[key], () => answer(key)))
    } else options.append(button('Выбрать этот снимок', () => answer(currentPhoto()), 'green'))
    box.append(options, feedback)
  }
  return box
}

function chapter() {
  if (!routeDone()) return
  hideGuide()
  modal(won ? 'Путешествие завершено!' : 'Донецк открыт!')
  if (!chapterShown) {
    chapterShown = true
    confetti()
  }
  panel.insertAdjacentHTML('beforeend', '<p>🌹 🌹 🌹 · Три встречи в Донецке</p><p>Отметь любимые места для открытки</p>')
  const list = document.createElement('div')
  list.className = 'picks'
  for (const id of routeIds) {
    const p = places[id]
    const b = button('', () => {
      hearts.has(id) ? hearts.delete(id) : hearts.add(id)
      render()
    })
    function render() {
      b.setAttribute('aria-pressed', String(hearts.has(id)))
      b.innerHTML = art(p.art) + (hearts.has(id) ? '♥ ' : '♡ ') + p.name
    }
    render()
    list.append(b)
  }
  panel.append(list, button('Сохранить PNG', () => postcard(true), 'green'),
    button('В альбом', () => collection(false)),
    button(won ? 'Вернуться в город' : 'Продолжить до 12 мест', () => panel.close()))
  paintIcons()
}
