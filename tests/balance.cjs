// Проверка модели без браузера. Стоимость и доход берём из самой игры.
const vm = require('node:vm')
const fs = require('node:fs')
const assert = require('node:assert/strict')
const model = fs.readFileSync(__dirname + '/../data.js', 'utf8')
function simulate() {
  assert.equal(new Set(places.map((p) => p.photo)).size, 12)
  assert.equal(new Set(places.map((p) => p.art)).size, 12)
  for (const p of places) {
    assert.ok(p.history.trim(), p.name)
    assert.ok(p.art >= 1 && p.art <= 12)
    for (const photo of [p.photo, ...p.extra]) {
      assert.ok(hasPhoto(photo), photo)
    }
  }
  const ids = Array.from({ length: 49 }, (_, i) => i)
  assert.equal(new Set(places.flatMap((p) => [p.photo, ...p.extra])).size, 36)
  // Перебираем все допустимые сочетания шахт и мест, включая крайние стратегии.
  for (let n = 1; n <= 12; n++) {
    found.add(n - 1)
    for (let k = 1; k <= tier() + 2; k++) {
      cells.clear()
      for (let j = 0; j < n + k; j++)
        cells.set(island[j], j < k ? { mine: 1 } : { place: j - k })
      const land = ids.filter(available)
      const free = land.length - cells.size
      assert.ok(free >= 1 && free <= 4)
      assert.equal(free === 1, n === 12 && k === 6)
      assert.ok(land.every(id => id % 7 < size() && Math.floor(id / 7) < size()))
      assert.ok([...cells.keys()].every(available))
      assert.ok(veins.slice(0, tier() + 1).every(available))
    }
  }
  // Даже если доход шахт уже превысил минимум инструмента, клик должен усилиться.
  for (const n of thresholds.slice(1)) {
    found.clear()
    for (let i=0;i<n-1;i++) found.add(i)
    for (let count=1;count<=tier()+2;count++) {
      cells.clear()
      for (let i=0;i<count;i++) cells.set(veins[i] ?? 8,{mine:3})
      const before = power()
      found.add(n-1)
      assert.ok(power()>before)
      found.delete(n-1)
    }
  }
  for (const cps of [0, 1, 3]) {
    cells.clear()
    found.clear()
    money = 0
    assert.deepEqual(ids.filter(available), [8])
    assert.equal(rich(8), false)
    let time = 0
    function buy(cost, seconds) {
      time += seconds
      money += rate() * seconds
      const delay =
        Math.max(0, cost - money) / (rate() + (!rate() ? 3 : cps) * power())
      time += delay
      money = Math.max(0, money - cost)
    }
    for (let i = 0; i < 12; i++) {
      assert.ok(ids.filter(available).some(id => !cells.has(id)))
      if ([0, 2, 5, 8].includes(i)) {
        let id = i === 0 ? 8 : veins[tier()]
        assert.ok(available(id))
        buy(minePrice(), 3)
        cells.set(id, { mine: 1, order: mines() + 1 })
      }
      for (const b of cells.values())
        if (b.mine && b.mine < 3 && i >= 1) {
          buy(upgradePrice(b), 2)
          b.mine++
        }
      buy(prices[i], i ? 10 : 4)
      if (!i) {
        assert.deepEqual(ids.filter(available), [1, 7, 8, 9, 15])
        assert.equal(rate(), 2)
        cells.set(1, { place: 0 })
      }
      if (i) {
        const free = ids.find(id => available(id) && !cells.has(id) && !rich(id))
        assert.ok(free !== undefined)
        cells.set(free, { place: i })
      }
      found.add(i)
      if (!i) {
        assert.equal(ids.filter(available).length, 6)
        assert.ok(available(veins[0]))
        cells.set(veins[0], cells.get(8))
        cells.delete(8)
        assert.equal(rate(), 4.4)
      }
    }
    assert.equal(landCount() - cells.size, 3)
    const economy = [rate(),power(),money,landCount(),tier()]
    for (const slug of route) completedStops.add(slug)
    assert.ok(routeDone())
    assert.deepEqual([rate(),power(),money,landCount(),tier()],economy)
    completedStops.clear()
    assert.ok(time >= 300 && time <= 600)
    console.log(
      cps + ' кликов/с после первой шахты, ' + Math.round(time) + ' с',
    )
  }
}
vm.runInNewContext(model + ';(' + simulate.toString() + ')()', {
  hasPhoto: (photo) => fs.existsSync(__dirname + '/../assets/' + photo + '.jpg'),
  console,
  assert,
})
