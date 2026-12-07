import * as THREE from "three";
import { AMBIENT_FILM_SLIDES } from "@/lib/museum/config";
import type { WordsContent } from "@/types/museum";

export function createOffscreenCanvas(width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

export function createCanvasTexture(
  source: HTMLCanvasElement | HTMLImageElement,
  repeat?: [number, number]
): THREE.CanvasTexture {
  const texture = new THREE.CanvasTexture(source as HTMLCanvasElement);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  if (repeat) {
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(repeat[0], repeat[1]);
  }
  return texture;
}

export function createFloorTexture(): THREE.CanvasTexture {
  const canvas = createOffscreenCanvas(256, 256);
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#d4d0c8";
    ctx.fillRect(0, 0, 256, 256);

    // Deterministic mineral grain keeps tile rendering consistent across reloads.
    let seed = 42;
    const nextRand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };

    for (let i = 0; i < 420; i++) {
      const alpha = (nextRand() * 0.05).toFixed(4);
      ctx.fillStyle = `rgba(120, 110, 95, ${alpha})`;
      ctx.fillRect(nextRand() * 256, nextRand() * 256, 3, 3);
    }

    ctx.strokeStyle = "#c0bbb2";
    ctx.lineWidth = 3;
    ctx.strokeRect(0, 0, 256, 256);
  }
  return createCanvasTexture(canvas, [16, 16]);
}

export function createCeilingTexture(): THREE.CanvasTexture {
  const canvas = createOffscreenCanvas(128, 128);
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#17191b";
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = "#2b2f33";
    ctx.lineWidth = 4;
    ctx.strokeRect(0, 0, 128, 128);
  }
  return createCanvasTexture(canvas, [14, 14]);
}

export function createGlowTexture(): THREE.CanvasTexture {
  const canvas = createOffscreenCanvas(256, 256);
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const gradient = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
    gradient.addColorStop(0, "rgba(255, 255, 255, 1)");
    gradient.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 256, 256);
  }
  return new THREE.CanvasTexture(canvas);
}

export function createShadowBlobTexture(): THREE.CanvasTexture {
  const canvas = createOffscreenCanvas(64, 64);
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    gradient.addColorStop(0, "rgba(0, 0, 0, 0.55)");
    gradient.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 64, 64);
  }
  return new THREE.CanvasTexture(canvas);
}

export function createProceduralArtCanvas(index: number, aspect: number): HTMLCanvasElement {
  const width = aspect >= 1 ? 600 : 400;
  const height = Math.round(width / aspect);
  const canvas = createOffscreenCanvas(width, height);
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;

  const hue = (index * 37 + 15) % 360;
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, `hsl(${hue}, 45%, 70%)`);
  sky.addColorStop(0.6, `hsl(${(hue + 30) % 360}, 50%, 55%)`);
  sky.addColorStop(1, `hsl(${hue}, 30%, 25%)`);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = `hsla(${hue}, 30%, 20%, 0.55)`;
  ctx.beginPath();
  ctx.moveTo(0, height * 0.72);
  ctx.bezierCurveTo(
    width * 0.3,
    height * 0.55,
    width * 0.6,
    height * 0.8,
    width,
    height * 0.62
  );
  ctx.lineTo(width, height);
  ctx.lineTo(0, height);
  ctx.fill();

  const fx = width * 0.5;
  const fy = height * 0.78;
  const unit = height * 0.2;
  ctx.fillStyle = "rgba(30, 22, 22, 0.82)";

  const figures: Array<[number, number]> = [
    [-0.55, 1],
    [0.5, 1.1],
  ];
  for (const [offsetX, scaleY] of figures) {
    ctx.beginPath();
    ctx.arc(fx + offsetX * unit, fy - unit * 1.55 * scaleY, unit * 0.28, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(fx + offsetX * unit - unit * 0.55, fy + unit * 0.9);
    ctx.quadraticCurveTo(
      fx + offsetX * unit,
      fy - unit * 1.3 * scaleY,
      fx + offsetX * unit + unit * 0.55,
      fy + unit * 0.9
    );
    ctx.fill();
  }

  const vignette = ctx.createRadialGradient(
    width / 2,
    height / 2,
    height * 0.3,
    width / 2,
    height / 2,
    height * 0.85
  );
  vignette.addColorStop(0, "rgba(0, 0, 0, 0)");
  vignette.addColorStop(1, "rgba(0, 0, 0, 0.4)");
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, width, height);

  return canvas;
}

function drawWrappedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  startY: number,
  maxWidth: number,
  lineHeight: number
): void {
  const paragraphs = text.split("\n");
  let y = startY;

  for (const paragraph of paragraphs) {
    const words = paragraph.split(" ");
    let line = "";
    for (const word of words) {
      const candidate = line ? `${line} ${word}` : word;
      if (ctx.measureText(candidate).width > maxWidth && line) {
        ctx.fillText(line, x, y);
        y += lineHeight;
        line = word;
      } else {
        line = candidate;
      }
    }
    ctx.fillText(line, x, y);
    y += lineHeight;
  }
}

export function drawWordsCanvas(canvas: HTMLCanvasElement, words: WordsContent): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const scale = canvas.width / 512;
  ctx.fillStyle = "#0d0e0e";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.textAlign = "center";
  ctx.fillStyle = "#8a8a86";
  ctx.font = `${11 * scale}px Georgia, "Times New Roman", serif`;

  const ctxWithSpacing = ctx as CanvasRenderingContext2D & { letterSpacing?: string };
  if ("letterSpacing" in ctxWithSpacing) {
    ctxWithSpacing.letterSpacing = `${3 * scale}px`;
  }
  ctx.fillText(words.eyebrow || "A PERMANENT COLLECTION", canvas.width / 2, 38 * scale);
  if ("letterSpacing" in ctxWithSpacing) {
    ctxWithSpacing.letterSpacing = "0px";
  }

  ctx.fillStyle = "#ebe7de";
  let titleSize = 50;
  ctx.font = `${titleSize * scale}px Georgia, "Times New Roman", serif`;
  const titleText = words.title || "For Emily";
  while (ctx.measureText(titleText).width > canvas.width - 60 * scale && titleSize > 20) {
    titleSize -= 2;
    ctx.font = `${titleSize * scale}px Georgia, "Times New Roman", serif`;
  }
  ctx.fillText(titleText, canvas.width / 2, 100 * scale);

  ctx.fillStyle = "#2a2c2b";
  ctx.fillRect(canvas.width / 2 - 90 * scale, 118 * scale, 180 * scale, 1.5 * scale);

  ctx.fillStyle = "#bdb9b0";
  ctx.font = `${17 * scale}px Georgia, "Times New Roman", serif`;
  drawWrappedText(
    ctx,
    words.message,
    canvas.width / 2,
    152 * scale,
    canvas.width - 80 * scale,
    25 * scale
  );

  ctx.fillStyle = "#8f8b83";
  ctx.font = `italic ${19 * scale}px Georgia, "Times New Roman", serif`;
  ctx.fillText(words.signature || "", canvas.width / 2, canvas.height - 26 * scale);
}

export function drawAmbientFilmFrame(canvas: HTMLCanvasElement, elapsedSeconds: number): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const hue = (elapsedSeconds * 10) % 360;
  const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
  gradient.addColorStop(0, `hsl(${hue}, 35%, 20%)`);
  gradient.addColorStop(1, `hsl(${(hue + 80) % 360}, 40%, 10%)`);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  for (let k = 0; k < 6; k++) {
    ctx.beginPath();
    ctx.fillStyle = `hsla(${(hue + k * 40) % 360}, 55%, 65%, 0.14)`;
    ctx.arc(
      320 + Math.cos(elapsedSeconds * 0.5 + k) * 220,
      180 + Math.sin(elapsedSeconds * 0.7 + k * 2) * 110,
      40 + k * 10,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }

  const slideIndex = Math.floor(elapsedSeconds / 3) % AMBIENT_FILM_SLIDES.length;
  const alpha = Math.max(
    0,
    Math.min(1, (elapsedSeconds % 3) * 1.5, (3 - (elapsedSeconds % 3)) * 1.5)
  );
  ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
  ctx.font = 'italic 44px Georgia, "Times New Roman", serif';
  ctx.textAlign = "center";
  ctx.fillText(AMBIENT_FILM_SLIDES[slideIndex], 320, 190);
}
