// Loads pictures once and unpacks the light panoramas. Panoramas store brightness as c / (1 + c), so highlights survive JPEG.
import { DataTexture, DataUtils, EquirectangularReflectionMapping, HalfFloatType, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, RGBAFormat, SRGBColorSpace, Texture } from '../vendor/three.js';

const lib = () => window.lib;
const pictures = new Map();

export function picture(id) {
  if (!pictures.has(id)) {
    pictures.set(id, new Promise((resolve, reject) => {
      const image = new Image();
      image.crossOrigin = 'anonymous';
      image.onload = () => resolve(image);
      image.onerror = () => {
        pictures.delete(id);
        reject(new Error(`Could not load ${id}`));
      };
      image.src = lib().getAsset(id)?.url || '';
    }));
  }
  return pictures.get(id);
}

export async function texture(id, { color = false, repeat = false } = {}) {
  const t = new Texture(await picture(id));
  if (color) t.colorSpace = SRGBColorSpace;
  if (repeat) {
    t.wrapS = RepeatWrapping;
    t.wrapT = RepeatWrapping;
  }
  t.minFilter = LinearMipmapLinearFilter;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

export async function panorama(id, balance = [1, 1, 1]) {
  const image = await picture(id);
  const { width, height } = image;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(image, 0, 0);
  const src = ctx.getImageData(0, 0, width, height).data;
  const tables = balance.map((gain) => Uint16Array.from({ length: 256 }, (_, i) => {
    const c = Math.min((i / 255) ** 2.2, 0.985);
    return DataUtils.toHalfFloat((c / (1 - c)) * gain);
  }));
  const one = DataUtils.toHalfFloat(1);
  const data = new Uint16Array(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const o = ((height - 1 - y) * width + x) * 4;
      data[o] = tables[0][src[i]];
      data[o + 1] = tables[1][src[i + 1]];
      data[o + 2] = tables[2][src[i + 2]];
      data[o + 3] = one;
    }
  }
  const t = new DataTexture(data, width, height, RGBAFormat, HalfFloatType);
  t.mapping = EquirectangularReflectionMapping;
  t.wrapS = RepeatWrapping;
  t.magFilter = LinearFilter;
  t.minFilter = LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}
