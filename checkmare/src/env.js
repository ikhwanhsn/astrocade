// A small lit room, blurred into reflections for the polished surfaces. Colours come from the realm.
import { BackSide, BoxGeometry, Mesh, MeshBasicMaterial, PMREMGenerator, Scene, SphereGeometry, Color } from '../vendor/three.js';

export function makeEnv(renderer, { sky, floor, key, side, back, power = 1 }) {
  const scene = new Scene();
  const things = [];
  const add = (geometry, color, strength, place, look = true) => {
    const material = new MeshBasicMaterial({ color: new Color(color).multiplyScalar(strength), side: BackSide });
    if (look) material.side = 2;
    const mesh = new Mesh(geometry, material);
    if (place) { mesh.position.set(...place); mesh.lookAt(0, 0, 0); }
    scene.add(mesh);
    things.push(geometry, material);
    return mesh;
  };
  add(new SphereGeometry(20, 24, 16), sky, 0.5 * power, null, false);
  add(new BoxGeometry(40, 0.5, 40), floor, 0.5 * power, [0.001, -6, 0]);
  add(new BoxGeometry(9, 5, 0.1), key, 9 * power, [-6, 10, 5]);
  add(new BoxGeometry(2, 12, 0.1), side, 7 * power, [12, 3, 2]);
  add(new BoxGeometry(2, 12, 0.1), side, 5 * power, [-12, 3, -3]);
  add(new BoxGeometry(12, 3, 0.1), back, 6 * power, [0, 5, -13]);
  add(new BoxGeometry(5, 2, 0.1), key, 5 * power, [3, 7, 11]);
  const maker = new PMREMGenerator(renderer);
  const target = maker.fromScene(scene, 0.035);
  maker.dispose();
  for (const t of things) t.dispose();
  return target;
}
