// Carbonの標準カーブ・時間を操作の意味に対応させる。
// https://carbondesignsystem.com/elements/motion/overview/
export const motion = {
  quick: 110,
  control: 150,
  state: 240,
  figure: 400,
  standard: [0.2, 0, 0.38, 0.9] as [number, number, number, number],
  expressive: [0.4, 0.14, 0.3, 1] as [number, number, number, number],
};

export const motionVars = {
  '--motion-quick': motion.quick + 'ms',
  '--motion-control': motion.control + 'ms',
  '--motion-state': motion.state + 'ms',
  '--motion-figure': motion.figure + 'ms',
  '--ease-standard': 'cubic-bezier(' + motion.standard.join(',') + ')',
  '--ease-expressive': 'cubic-bezier(' + motion.expressive.join(',') + ')',
};
