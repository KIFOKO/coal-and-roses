const debug = document.createElement('button')
debug.id = 'debug'
debug.hidden = true
debug.title = 'Перейти на следующий уровень · F3 скрывает кнопку'
debug.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="6" y="6" width="12" height="15" rx="6"/><path d="M9 7 6 3m9 4 3-4M2 8l4 3h12l4-3M2 15h4m12 0h4M2 22l5-4m10 0 5 4M12 11v10"/></svg>Уровень ▸'
document.body.append(debug)
document.addEventListener('keydown', e => {
  if (e.code !== 'F3') return
  e.preventDefault()
  if (!e.repeat && !won) debug.hidden = !debug.hidden
})

// Один ручной клик в секунду и непрерывная добыча до накопления цены.
function simulateMining(cost, delay) {
  const income = rate(), click = power()
  const seconds = Math.max(delay, Math.ceil((cost-money)/(income+click)))
  simulatedSeconds += seconds
  clicks += seconds
  manual += seconds*click
  passive += seconds*income
  money += seconds*(income+click)
}
function autoBuild(mine) {
  const free = island.filter(id=>available(id) && !cells.has(id))
  const id = free.find(id=>rich(id)===mine) ?? free[0]
  simulateMining(mine ? minePrice() : prices[found.size], mine ? 3 : 8)
  choice = mine ? {mine:1} : {place:found.size}
  build(id,true)
}
function developMines() {
  while (mines()<tier()+2 && landCount()>cells.size) autoBuild(true)
  for(const b of cells.values()) {
    while(b.mine && b.mine<3) {
      const price = upgradePrice(b)
      simulateMining(price,2)
      money -= price
      spent += price
      b.mine++
    }
  }
}
debug.onclick = () => {
  if (won || panel.open) return
  const oldPower = power()
  const target = thresholds[tier()+1]
  $('skip').click()
  flight = 0
  pendingLevel = false
  const previous = landCount()
  if (!mines()) autoBuild(true)
  while (found.size<target) {
    if (found.size) developMines()
    autoBuild(false)
  }
  developMines()
  simulateMining(0,5)
  expand(previous)
  syncCitySound()
  resetHint()
  update()
  checkVictory()
  debug.hidden = won
  levelEffect(oldPower)
  celebrateXP()
}
