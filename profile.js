const defaultGrade = {
  scene: { vignette: 36, fog: 26, bloom: 12 },
  background: { hue: 0, saturation: 78, light: 88, contrast: 100 },
  tiles: { hue: 0, saturation: 93, light: 100, contrast: 104 },
  buildings: { hue: 0, saturation: 106, light: 104, contrast: 100 },
  menu: { hue: 0, saturation: 100, light: 100, contrast: 100 },
}

// Смещения в процентах ширины кадра, размеры и наклон проекции в процентах.
defaultGrade.shadows = Object.fromEntries(Object.entries({
  mine1: [5,7,103,26,32,34], mine2: [5,8,105,27,34,36], mine3: [5,8,102,29,39,35],
  park: [4,6,104,52,15,28], arena: [4,6,103,46,16,32], garden: [5,6,102,54,18,30],
  plaza: [3,4,99,27,43,38], tower: [2,3,102,19,50,37], dahl: [5,7,105,43,20,34],
  statues: [3,6,103,52,19,30], derkul: [4,6,104,55,14,31], lakes: [2,3,100,92,0,18],
  chalk: [4,6,103,34,25,32], artem: [3,3,88,22,44,37], lavra: [4,7,101,32,31,34],
}).map(([key,[x,y,width,height,skew,opacity]]) => [key,{x,y,width,height,skew,opacity}]))
