import { FIELD } from '../game/field.ts';
import type { Images } from './images.ts';

type Color = 'black' | 'white' | 'gray' | 'red' | 'purple';

interface Text {
  size: number;
  color?: Color;
  font?: 'Carlito' | 'Arimo';
}

/** Draws on the field with the coordinates of the original: `y` counts from the bottom. */
export class Painter {
  private readonly canvas: HTMLCanvasElement;
  private readonly images: Images;
  private readonly context: CanvasRenderingContext2D;
  private readonly colors: CSSStyleDeclaration;

  constructor(canvas: HTMLCanvasElement, images: Images) {
    const context = canvas.getContext('2d', { alpha: false });
    if (!context) throw new Error('This browser cannot draw on a canvas.');
    this.canvas = canvas;
    this.images = images;
    this.context = context;
    this.colors = getComputedStyle(document.documentElement);
  }

  /** Starts a new picture, as sharp as the screen allows. */
  clear() {
    const width = Math.round(this.canvas.clientWidth * devicePixelRatio);
    if (this.canvas.width !== width || this.canvas.height !== 2 * width) {
      this.canvas.width = width;
      this.canvas.height = 2 * width;
    }
    const scale = width / FIELD.width;
    this.context.setTransform(scale, 0, 0, scale, 0, 0);
    this.rectangle(FIELD.width / 2, FIELD.height / 2, FIELD.width, FIELD.height, 'black');
  }

  rectangle(centerX: number, centerY: number, width: number, height: number, color: Color) {
    this.context.fillStyle = this.color(color);
    this.context.fillRect(centerX - width / 2, FIELD.height - centerY - height / 2, width, height);
  }

  image(name: keyof Images, centerX: number, centerY: number, width: number, height: number) {
    this.context.drawImage(
      this.images[name],
      centerX - width / 2,
      FIELD.height - centerY - height / 2,
      width,
      height,
    );
  }

  /** Text around a point. */
  textAround(text: string, centerX: number, centerY: number, style: Text) {
    const { fontSize, ascent } = this.prepareText('center', style);
    // The original centred a picture of the text with empty space below. 0.41 is measured from it.
    const baseline = FIELD.height - centerY + (ascent - fontSize * 0.41) / 2;
    this.context.fillText(text, centerX, baseline);
  }

  /** Text that stands on `y`, either centred on `x` or starting there. */
  textOn(text: string, x: number, y: number, align: 'center' | 'left', style: Text) {
    const { fontSize } = this.prepareText(align, style);
    this.context.fillText(text, x, FIELD.height - y - fontSize / 4);
  }

  private prepareText(align: CanvasTextAlign, { size, color = 'white', font = 'Carlito' }: Text) {
    // The original counted in points, a quarter larger than pixels.
    const fontSize = size * 1.25;
    this.context.font = `${fontSize}px ${font}`;
    this.context.textAlign = align;
    this.context.fillStyle = this.color(color);
    return { fontSize, ascent: this.context.measureText('').fontBoundingBoxAscent };
  }

  private color(name: Color): string {
    return this.colors.getPropertyValue(`--${name}`);
  }
}
