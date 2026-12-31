// Content tables: snacks, classrooms with their teachers, and unlockable looks for the kid.

export const SNACKS = [
  { kind: 'cookie', bites: 3, name: ['Cookie', 'Kue Kering'] },
  { kind: 'banana', bites: 3, name: ['Banana', 'Pisang'] },
  { kind: 'sandwich', bites: 4, name: ['Sandwich', 'Roti Isi'] },
  { kind: 'bar', bites: 4, name: ['Choco Bar', 'Cokelat'] },
  { kind: 'donut', bites: 5, name: ['Donut Box', 'Satu Lusin Donat'] },
  { kind: 'bag', bites: 5, name: ['Chip Bag', 'Sebungkus Keripik'] },
  { kind: 'cup', bites: 6, name: ['Cup Noodles', 'Mie Cup'] },
  { kind: 'slice', bites: 6, name: ['Melon Slice', 'Semangka Potong'] },
  { kind: 'pizza', bites: 7, name: ['Whole Pizza', 'Pizza Utuh'] },
  { kind: 'burger', bites: 7, name: ['Burger Tower', 'Menara Burger'] },
  { kind: 'melon', bites: 8, name: ['Whole Watermelon', 'Semangka Utuh'] },
  { kind: 'drumstick', bites: 8, name: ['Roast Chicken', 'Ayam Panggang'] },
  { kind: 'bowl', bites: 8, name: ['Spaghetti Bowl', 'Semangkuk Spaghetti'] },
  { kind: 'icecream', bites: 9, name: ['Ice Cream Tub', 'Sekotak Es Krim'] },
  { kind: 'jelly', bites: 9, name: ['Jelly Mountain', 'Gunung Jeli'] },
  { kind: 'cake', bites: 9, name: ['Birthday Cake', 'Kue Ulang Tahun'] },
  { kind: 'cheese', bites: 9, name: ['Cheese Wheel', 'Roda Keju'] },
  { kind: 'popcorn', bites: 10, name: ['Popcorn Bucket', 'Ember Popcorn'] },
  { kind: 'lunchbox', bites: 10, name: ['Teacher\'s Lunchbox', 'Kotak Makan Guru'] },
  { kind: 'slime', bites: 10, name: ['Science Slime', 'Lendir Laboratorium'] },
  { kind: 'machine', bites: 11, name: ['Vending Machine', 'Mesin Jajan'] },
  { kind: 'board', bites: 11, name: ['Chalkboard', 'Papan Tulis'] },
  { kind: 'trophy', bites: 12, name: ['School Trophy', 'Piala Sekolah'] },
  { kind: 'table', bites: 14, name: ['The Whole Table', 'Seisi Meja Makan'] },
];

// Each classroom has its own teacher, wall, floor and props. Three snacks per room.
export const PLACES = [
  { name: ['Class 1A', 'Kelas 1A'], wall: '#9fd6c6', wall2: '#7fc1b0', floor: '#c98d54', floor2: '#ad7642', board: '#2f5a45', props: 'class',
    teacher: { who: 'Mr. Grumpy',  skin: '#f0b98a', hair: '#6b4a3a', style: 'bald', glasses: true, top: '#7d5ba6', tie: '#ffcc33', brow: '#3d2c22', acc: 'none' } },
  { name: ['The Library', 'Perpustakaan'], wall: '#e8c98f', wall2: '#d4b276', floor: '#8a6a4a', floor2: '#72563a', board: '#3c4f6b', props: 'library',
    teacher: { who: 'Mrs. Snooze',  skin: '#e6a97d', hair: '#b9b3ad', style: 'bun', glasses: true, top: '#4f8f6f', tie: '#f4efe2', brow: '#5a524c', acc: 'none' } },
  { name: ['Art Room', 'Ruang Seni'], wall: '#f4b6c2', wall2: '#e29aa9', floor: '#b98a5b', floor2: '#9d7146', board: '#5a4a7a', props: 'art',
    teacher: { who: 'Ms. Palette',  skin: '#f6c59d', hair: '#e0532f', style: 'beret', glasses: false, top: '#4a7fd6', tie: '#ffd23a', brow: '#8a3418', acc: 'brush' } },
  { name: ['The Cafeteria', 'Kantin'], wall: '#ffe08a', wall2: '#f0c96a', floor: '#d8d2c4', floor2: '#bcb6a6', board: '#3f6d5c', props: 'canteen',
    teacher: { who: 'Coach Blast',  skin: '#c98f63', hair: '#2e2a2a', style: 'cap', glasses: false, top: '#e85d3a', tie: '#ffffff', brow: '#1e1a1a', acc: 'whistle' } },
  { name: ['Exam Hall', 'Aula Ujian'], wall: '#c7d3e8', wall2: '#aebbd6', floor: '#9a8f7d', floor2: '#827864', board: '#2f415c', props: 'exam',
    teacher: { who: 'Inspector Sharp',  skin: '#f2c7a5', hair: '#d9d2c9', style: 'short', glasses: true, top: '#3a4560', tie: '#d94f4f', brow: '#6e6458', acc: 'clipboard' } },
  { name: ['Science Lab', 'Lab Sains'], wall: '#bfe3ea', wall2: '#a3cfd9', floor: '#b8b2a8', floor2: '#9c968b', board: '#1d3b52', props: 'lab',
    teacher: { who: 'Robo-Teacher',  skin: '#a9c6d6', hair: '#7f97a8', style: 'robot', glasses: false, top: '#6b7f92', tie: '#59e3ff', brow: '#2b3a48', acc: 'antenna' } },
  { name: ['Music Room', 'Ruang Musik'], wall: '#d8bce8', wall2: '#bfa0d2', floor: '#a77a54', floor2: '#8a6242', board: '#4d3a6b', props: 'music',
    teacher: { who: 'Maestro Forte',  skin: '#eeb78b', hair: '#e8e4dc', style: 'wild', glasses: false, top: '#3d3a6b', tie: '#ff6f91', brow: '#cfc8bb', acc: 'baton' } },
  { name: ['Principal\'s Office', 'Ruang Kepala Sekolah'], wall: '#e9d7b6', wall2: '#d2bd97', floor: '#7a5638', floor2: '#624428', board: '#3a2b22', props: 'office',
    teacher: { who: 'Principal Stone',  skin: '#dca27d', hair: '#8d8a86', style: 'bun', glasses: true, top: '#5a3d5c', tie: '#ffd23a', brow: '#4a4642', acc: 'none' } },
];

export const LOOKS = [
  { id: 'chomper', unlock: 0, hat: 'cap', color: '#e94f4f', hatColor: '#ffd23a', name: ['Chomper', 'Si Jago Makan'] },
  { id: 'chef', unlock: 4, hat: 'chef', color: '#ffffff', hatColor: '#ffffff', name: ['Chef', 'Koki'] },
  { id: 'ninja', unlock: 8, hat: 'ninja', color: '#3b3f5c', hatColor: '#e94f4f', name: ['Ninja', 'Ninja'] },
  { id: 'astro', unlock: 13, hat: 'astro', color: '#dfe9f5', hatColor: '#7fd6ff', name: ['Astro', 'Astronaut'] },
  { id: 'king', unlock: 18, hat: 'crown', color: '#b44bd6', hatColor: '#ffd23a', name: ['Snack King', 'Raja Jajan'] },
  { id: 'golden', unlock: 24, hat: 'cap', color: '#ffcb2e', hatColor: '#fff3b0', name: ['Golden Chomper', 'Emas'] },
];

export const UPGRADES = [
  { id: 'chew', max: 3, icon: 'jaw', name: ['Bigger Bites', 'Gigitan Lebih Cepat'], desc: ['Chew 10% faster', 'Kunyah 10% lebih cepat'] },
  { id: 'teacher', max: 4, icon: 'clock', name: ['Slow Chalk', 'Kapur Lambat'], desc: ['Teacher takes 8% longer', 'Guru butuh 8% waktu lebih lama'] },
  { id: 'grace', max: 3, icon: 'shoe', name: ['Quiet Socks', 'Kaus Kaki Sunyi'], desc: ['A little longer to stop', 'Sedikit lebih lama untuk berhenti'] },
  { id: 'heart', max: 2, icon: 'heart', name: ['Hidden Snack', 'Camilan Rahasia'], desc: ['+1 heart, refill one now', '+1 nyawa, isi satu sekarang'] },
  { id: 'bonus', max: 99, icon: 'star', name: ['Second Helpings', 'Tambahan Porsi'], desc: ['+15% points', '+15% poin'] },
];

export function snackAt(index) {
  const lap = Math.floor(index / SNACKS.length);
  const base = SNACKS[index % SNACKS.length];
  return { ...base, bites: base.bites + lap * 4, lap };
}
export function placeAt(index) {
  return PLACES[Math.floor(index / 3) % PLACES.length];
}
export function snackLabel(index, lang) {
  const lap = Math.floor(index / SNACKS.length);
  const base = SNACKS[index % SNACKS.length];
  return base.name[lang === 'id' ? 1 : 0];
}
export function placeLabel(index, lang) {
  return placeAt(index).name[lang === 'id' ? 1 : 0];
}
