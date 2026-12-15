// Карточки используют номера локальных фотографий и индексы спрайтов.
const galleries = [
  ['0-0', '0-132'],
  ['1-0', '1-6'],
  ['2-12', '2-15'],
  ['3-3', '3-1'],
  ['4-3', '4-7'],
  ['5-3', '5-5'],
  ['6-1', '6-10'],
  ['7-0', '7-5'],
  ['8-3', '8-4'],
  ['12-2', '12-5'],
  ['13-0', '13-3'],
  ['15-0', '15-1'],
]
const places = [
  [
    191,
    3,
    'Парк Щербакова',
  ],
  [
    8,
    2,
    'Донбасс Арена',
  ],
  [
    7,
    1,
    'Театр оперы и балета',
  ],
  [
    180,
    6,
    'Планетарий',
  ],
  [
    52,
    10,
    'Набережная Кальмиуса',
  ],
  [
    4,
    4,
    'Донбасс Палас',
  ],
  [
    183,
    8,
    'Художественный музей',
  ],
  [
    177,
    11,
    'РСК «Олимпийский»',
  ],
  [
    86,
    12,
    'Гостиница «Великобритания»',
  ],
  [
    5,
    9,
    'Площадь Ленина',
  ],
  [
    54,
    13,
    'Улица Артёма',
  ],
  [
    185,
    7,
    'Театральная площадь',
  ],
].map(([photo, art, name], id) => ({
  extra: galleries[id],
  photo,
  art,
  name,
}))
const prices = [
  25, 100, 300, 800, 1700, 2900, 4700, 6800, 9400, 13000, 18000, 24000,
]
const thresholds = [0, 2, 5, 8, 12]
const tools = [
  'Кирка',
  'Отбойный молоток',
  'Бур',
  'Экскаватор',
  'Горный комбайн',
]
const veins = [2, 14, 10, 17, 24]
// Порядок не зависит от того, сколько шахт куплено и куда их переместили.
const island = [8, 1, 7, 9, 15, 2, 14, 0, 16, 10, 22, 17, 23, 3, 21, 24, 11, 25, 18, 30, 29, 31]
const cells = new Map(),
  found = new Set(),
  hearts = new Set()
function landCount() {
  if (!found.size) return cells.size ? 5 : 1
  const extra = found.size === 1 || thresholds.includes(found.size)
  return cells.size + (extra ? 4 : 3)
}
function available(id) {
  const index = island.indexOf(id)
  return index >= 0 && index < landCount()
}
let paused = false,
  money = 0,
  choice = null,
  selected = null,
  hover = null,
  lastBuild = -1,
  builtAt = 0
function tier() {
  return thresholds.filter((n) => found.size >= n).length - 1
}
function size() {
  return landCount() <= 9 ? 3 : landCount() <= 16 ? 4 : 5
}
function mines() {
  return [...cells.values()].filter((b) => b.mine).length
}
function rich(id) {
  return veins.includes(id)
}
function yieldOf(id, stars) {
  return [0, 2, 6, 18][stars] * (rich(id) ? 2 : 1)
}
function rate() {
  let base = 0
  for (const [id, b] of cells) if (b.mine) base += yieldOf(id, b.mine)
  return (base * (10 + found.size)) / 10
}
function power() {
  return Math.max([1, 5, 15, 40, 100][tier()], Math.ceil(rate() / 5))
}
function minePrice() {
  return [10, 70, 350, 1200, 2700, 5000][mines()]
}
function upgradePrice(b) {
  return [0, 40, 120][b.mine] * b.order
}
