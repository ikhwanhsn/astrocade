// The twelve wishes. Each world lists its road as beats, in order, so something new arrives on purpose.
// s straight, l r bends, L R sharp bends, z S-bend, g choice of rider, h soft things, o one hard thing, O slalom,
// c cows, t oncoming traffic, v slow vehicle, j jump, J jump over a gap, f falling things, w wind, i ice, n narrow,
// e geysers, b humps, S sweeping things, B bouncy things, X the big moment
export const WORLDS = [
  { id: 'hills', sides: ['flat', 'flat'], beats: 's g h r c l g j', hard: 'rock', soft: 'hay', fall: 'hay', truck: 'truck' },
  { id: 'pass', sides: ['wall', 'drop'], beats: 'l o g R z X g L t r g j n O', hard: 'rock', soft: 'cone', fall: 'boulder', truck: 'truck' },
  { id: 'jungle', sides: ['wall', 'drop'], beats: 'r h g J L n g S z J O g v R X', hard: 'log', soft: 'crate', fall: 'coconut', sweep: 'croc', truck: 'truck' },
  { id: 'desert', sides: ['flat', 'drop'], beats: 'b l g O j w g R h S g t z b X', hard: 'cactus', soft: 'skull', fall: 'boulder', sweep: 'tumble', truck: 'truck' },
  { id: 'snow', sides: ['wall', 'drop'], beats: 'l i g O X R g i j z g f L c n', hard: 'pine', soft: 'snowman', fall: 'snowball', sweep: 'snowball', truck: 'plow' },
  { id: 'volcano', sides: ['wall', 'drop'], beats: 'e g R O f g z J L e g n X t R o j', hard: 'lava', soft: 'crate', fall: 'ember', sweep: 'boulder', truck: 'truck' },
  { id: 'city', sides: ['rail', 'rail'], beats: 't g z v j g R t O L g n t X z v o', hard: 'barrier', soft: 'cone', fall: 'donut', sweep: 'taxi', truck: 'taxi' },
  { id: 'park', sides: ['rail', 'rail'], beats: 'b g L b B g R j b S g z X b J L O', hard: 'gate', soft: 'balloons', fall: 'balloons', sweep: 'horse', truck: 'horse' },
  { id: 'dino', sides: ['wall', 'drop'], beats: 'l g o X R g S z e g L J n f g O v j', hard: 'bone', soft: 'fern', fall: 'boulder', sweep: 'raptor', truck: 'trike' },
  { id: 'sea', sides: ['drop', 'drop'], beats: 'S g l w O g X R j g S i z w g L J h X', hard: 'anchor', soft: 'crate', fall: 'fish', sweep: 'wave', truck: 'crab' },
  { id: 'sky', sides: ['drop', 'drop'], beats: 'B g r j w g L J B g X z n O g S B R J', hard: 'thunder', soft: 'puff', fall: 'star', sweep: 'balloonist', truck: 'plane' },
  { id: 'moon', sides: ['flat', 'flat'], beats: 'j g l O J g z S f g R X b J g L t j X', hard: 'crater', soft: 'crate', fall: 'meteor', sweep: 'ufo', truck: 'rover', gravity: 0.42 },
];
export const worldOf = (trip) => WORLDS[trip % WORLDS.length];
export const lapOf = (trip) => Math.floor(trip / WORLDS.length);
