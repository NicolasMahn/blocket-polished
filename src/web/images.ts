import block from './assets/block.png';
import blocket from './assets/blocket.png';
import quickBlock from './assets/quick-block.png';
import soundOff from './assets/sound-off.png';
import soundOn from './assets/sound-on.png';

const FILES = { block, blocket, quickBlock, soundOff, soundOn };

export type Images = Record<keyof typeof FILES, HTMLImageElement>;

export async function loadImages(): Promise<Images> {
  const images = Object.entries(FILES).map(async ([name, file]) => {
    const image = new Image();
    image.src = file;
    await image.decode();
    return [name, image] as const;
  });
  return Object.fromEntries(await Promise.all(images)) as Images;
}
