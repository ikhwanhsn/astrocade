// Who can climb on. h = how much taller the pile gets, m = weight, from = first trip that offers them.
export const RIDERS = {
  grandpa: { h: 1.25, m: 1, from: 0 }, // asleep, pays his fare
  hen: { h: 0.95, m: 0.6, from: 0 }, // lays golden eggs
  goat: { h: 1.15, m: 0.9, from: 1 }, // eats hay and crates for coins
  strong: { h: 1.3, m: 1.2, from: 1 }, // holds the pile stiff
  tuba: { h: 1.25, m: 1.1, from: 2 }, // toots, traffic moves over
  acrobat: { h: 1.2, m: 0.8, from: 2 }, // catches Grandma once
  sumo: { h: 1.35, m: 2, from: 3 }, // takes two bumps
  balloon: { h: 1.15, m: 0.4, from: 3 }, // floaty jumps
  penguin: { h: 1.05, m: 0.8, from: 4 }, // no slipping on ice
  octopus: { h: 1.1, m: 1, from: 5 }, // pulls Grandma back up at once
  robot: { h: 1.25, m: 1.4, from: 6 }, // coin magnet
  giraffe: { h: 2.3, m: 1.5, from: 7 }, // very tall, doubles coins
  dino: { h: 1.3, m: 1.4, from: 8 }, // roars rocks away
  astro: { h: 1.3, m: 1, from: 9 }, // longer turbo
  alien: { h: 1.1, m: 0.6, from: 10 }, // thrills Grandma
  cow: { h: 1.35, m: 1.6, from: 99 }, // you do not choose a cow
};
export const GRANDMA = { h: 1.5, m: 1 };

// What Grandma's family lets you drive.
export const CARS = {
  car: { price: 0 },
  tub: { price: 100, slide: 0.8, joy: 1.35 },
  van: { price: 300, magnet: 3.2 },
  tractor: { price: 600, soft: true, stiff: 1.2, speed: 0.94 },
  sofa: { price: 1500, jump: 1.3, joy: 1.15 },
  monster: { price: 2600, soft: true, armor: true },
  duck: { price: 4000, float: true },
  bed: { price: 6000, turbo: 2.5, joy: 1.25 },
};
