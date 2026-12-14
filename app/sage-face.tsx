"use client";
import { useEffect, useRef, type RefObject } from "react";
import type { Mood } from "../lib/performance";
import type { Pose } from "./use-voice";

// Landmarks are in the original 1122 × 1402 portrait. The lower jaw turns
// about the hinge behind the muzzle. The two fur surfaces meet at the lip
// seam, leaving only the newly exposed oral cavity visible between them.
const expressions: Record<Mood, [number, number, number]> = {
  calm: [0, 0, 0],
  care: [-1, 9, 0.14],
  bright: [0.78, 3, 0.24],
  curious: [0.1, 10, -0.09],
  thoughtful: [-0.67, -5, 0.11],
};
const sheepBox = { x: 370, y: 328, w: 400, h: 424 };
function draw(
  c: CanvasRenderingContext2D,
  img: HTMLImageElement,
  jaw: number,
  round: number,
  smile: number,
  brow: number,
  squint: number,
  blink: number,
) {
  const { x, y, w, h } = sheepBox;
  c.drawImage(img, x, y, w, h, x, y, w, h);
  // Eyelids roll over the visible iris, the outer brow softens less
  // than the inner one when the expression turns sympathetic.
  for (const [cx, dir] of [
    [468, 1],
    [676, -1],
  ]) {
    for (let i = -60; i < 60; i++) {
      const px = cx + i,
        t = (i * dir) / 60,
        falloff = (1 - t * t) ** 2;
      const lift = brow * falloff * (0.95 + t);
      const closure =
        Math.min(0.97, squint + blink) * Math.min(1, falloff * 1.8);
      const upper = 397 + 11 * t * t,
        lower = 431 - 4 * t * t;
      const up = upper - lift * 0.48 + closure * 24,
        low = lower - closure * 9;
      const strip = (a: number, b: number, p: number, q: number) =>
        c.drawImage(img, px, a, 1, b - a, px, p, 1, q - p + 0.45);
      strip(334, 377, 334, 377 - lift);
      strip(377, upper, 377 - lift, up);
      strip(upper, lower, up, Math.max(up + 1, low));
      strip(lower, 483, Math.max(up + 1, low), 483);
    }
  }
  const center = 585,
    angle = 0.235 * jaw,
    drop = 145 * Math.sin(angle);
  const depth = 145 * (1 - Math.cos(angle));
  const mouth = c.createRadialGradient(
    center,
    589 + drop,
    0,
    center,
    587 + drop,
    66,
  );
  mouth.addColorStop(0, "#54212a");
  mouth.addColorStop(0.6, "#351718");
  mouth.addColorStop(1, "#1f0f10");
  c.fillStyle = mouth;
  c.fillRect(520, 563, 130, 63);
  c.beginPath();
  c.ellipse(
    center,
    588 + drop,
    39 - 12 * round,
    Math.max(0.5, 11 * jaw),
    0,
    0,
    Math.PI * 2,
  );
  const tongue = c.createLinearGradient(
    0,
    588 + drop - 11 * jaw,
    0,
    590 + drop,
  );
  tongue.addColorStop(0, "#ad6660");
  tongue.addColorStop(1, "#682d33");
  c.fillStyle = tongue;
  c.fill();
  for (let i = -110; i < 110; i++) {
    const px = center + i,
      u = i / 80;
    const seam =
      583 -
      3 * u * u -
      21 * Math.pow(Math.min(1, Math.abs(u)), 3.4) -
      2 * Math.exp(-((i - 5) ** 2) / 55);
    const cheek =
      Math.exp(-(((Math.abs(i) - 67) / 28) ** 2)) *
      Math.min(1, (110 - Math.abs(i)) / 20);
    const lift = smile * 13 * cheek;
    const aperture = Math.max(0, 1 - (i / (65 - 19 * round)) ** 2) ** 1.35;
    const top = seam - lift - 5 * jaw * aperture;
    const bottom = top + (drop + 4 * jaw) * aperture;
    // Slight foreshortening of the front plane as the chin rotates away.
    const chin =
      649 + drop * 0.49 * Math.max(0, 1 - (i / 110) ** 2) - depth * aperture;
    c.drawImage(img, px, 535, 1, seam - 535, px, 535, 1, top - 535 + 0.42);
    c.drawImage(
      img,
      px,
      seam,
      1,
      649 - seam,
      px,
      bottom,
      1,
      chin - bottom + 0.4,
    );
    c.drawImage(img, px, 649, 1, 100, px, chin, 1, 749 - chin + 0.4);
    if (bottom - top > 1) {
      c.fillStyle = "rgba(24,8,9,.4)";
      c.fillRect(px, top, 1, Math.min(3, bottom - top));
    }
  }
}
// Native coordinates on the 1122 × 1402 conversation artwork:
// left/right eye, eye line, radius, mouth centre, seam, half width, corner rise.
const landmarks = [
  [456, 676, 394, 20, 572, 564, 72, 12],
  [437, 685, 370, 15, 571, 567, 90, 4],
  [479, 650, 353, 15, 570, 538, 82, -9],
  [470, 655, 404, 18, 564, 532, 60, 6],
  [475, 664, 383, 14, 571, 539, 69, 8],
  [455, 665, 327, 21, 562, 428, 86, 8],
  [458, 675, 397, 15, 573, 687, 48, 6],
  null,
  [488, 646, 400, 18, 575, 568, 83, 21],
  [466, 655, 409, 17, 564, 505, 67, 32],
  [474, 660, 383, 15, 572, 564, 77, 7],
  [448, 675, 386, 12, 573, 518, 91, 9],
] as const;
const jewels = [
  [565, 260],
  [562, 254],
  [564, 220],
  [562, 275],
  [568, 257],
  [562, 216],
  [565, 258],
  [570, 298],
  [616, 1027],
  [563, 298],
  [565, 255],
  [561, 243],
];
export const portraitUrl = (host: number) =>
  host === 7 ? "/master.webp" : "/masters/" + host + ".webp";
export function gemPosition(host: number) {
  const [x, y] = jewels[host];
  return { left: (x / 1122) * 100 + "%", top: (y / 1402) * 100 + "%" };
}
const portraitBox = { x: 354, y: 242, w: 416, h: 516 };
function drawPortrait(
  c: CanvasRenderingContext2D,
  img: HTMLImageElement,
  host: number,
  jaw: number,
  round: number,
  smile: number,
  brow: number,
  squint: number,
  blink: number,
) {
  const marks = landmarks[host];
  if (!marks) return;
  const [left, right, eyes, r, x0, y0, width, curve] = marks;
  const { x, y, w, h } = portraitBox;
  c.drawImage(img, x, y, w, h, x, y, w, h);
  for (const center of [left, right]) {
    const radius = r + 29;
    for (let i = -radius; i < radius; i++) {
      const k = (1 - (i / radius) ** 2) ** 2,
        px = center + i;
      const close =
        Math.max(0, Math.min(0.97, blink + squint)) * Math.min(1, 1.65 * k);
      const lift = brow * 0.8 * k,
        top = eyes - r,
        bottom = eyes + r;
      const a = top - lift + close * r * 1.25,
        b = bottom - lift - close * r * 0.75;
      c.drawImage(
        img,
        px,
        top - 55,
        1,
        55,
        px,
        top - 55,
        1,
        a - top + 55 + 0.3,
      );
      c.drawImage(img, px, top, 1, 2 * r, px, a, 1, b - a + 0.3);
      c.drawImage(img, px, bottom, 1, 40, px, b, 1, bottom + 40 - b + 0.3);
    }
  }
  const extent = width + 25;
  const beak = host === 9;
  for (let i = -extent; i < extent; i++) {
    const px = x0 + i,
      t = Math.min(1, Math.abs(i / width));
    const seam = y0 - curve * (beak ? Math.min(1, t * 1.45) ** 0.6 : t ** 3);
    const lift = smile * (beak ? 2 : 7) * Math.sin((i / extent) * Math.PI) ** 2;
    const gap =
      jaw *
      Math.min(host === 5 ? 16 : 28, width * 0.42) *
      Math.max(0, 1 - (i / (width * (1 - round * 0.24))) ** 2) ** 1.4;
    const a = seam - lift - gap * 0.12,
      b = a + gap;
    const chin = host === 6 ? 53 : 68;
    c.fillStyle = "#2e1117";
    c.fillRect(px, a, 1, gap);
    if (!beak && gap > 6) {
      c.fillStyle = "#853e46";
      c.fillRect(px, b - gap * 0.22, 1, gap * 0.22);
    }
    c.drawImage(
      img,
      px,
      seam - 44,
      1,
      44,
      px,
      seam - 44,
      1,
      a - seam + 44 + 0.35,
    );
    c.drawImage(img, px, seam, 1, chin, px, b, 1, seam + chin - b + 0.35);
  }
}
export default function SageFace({
  host,
  mood,
  sample,
}: {
  host: number;
  mood: Mood;
  sample: RefObject<() => Pose>;
}) {
  const customRig = host !== 7;
  const box = customRig ? portraitBox : sheepBox;
  const canvas = useRef<HTMLCanvasElement>(null),
    target = useRef(mood);
  useEffect(() => {
    target.current = mood;
  }, [mood]);
  useEffect(() => {
    const c = canvas.current?.getContext("2d");
    if (!c) return;
    c.translate(-box.x, -box.y);
    const img = new Image();
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    let stopped = false,
      id = 0,
      frame = 0,
      jaw = 0,
      round = 0,
      blink = 0,
      nextBlink = performance.now() + 2900;
    const values = [0, 0, 0];
    function animate(now: number) {
      if (stopped || !c) return;
      id = requestAnimationFrame(animate);
      if (now - frame < 29 || document.hidden) return;
      frame = now;
      const pose = sample.current(),
        desired = expressions[target.current];
      let dirty = frame < 200 || !canvas.current?.dataset.ready;
      for (let i = 0; i < 3; i++) {
        const dx = desired[i] - values[i];
        if (Math.abs(dx) > 0.002) dirty = true;
        values[i] += dx * (reduce.matches ? 1 : 0.16);
      }
      const a = pose.jaw - jaw,
        b = pose.round - round;
      if (Math.abs(a) + Math.abs(b) > 0.004) dirty = true;
      jaw += a * (a > 0 ? 0.76 : 0.63);
      round += b * 0.5;
      if (now > nextBlink + 200) nextBlink = now + 3000 + Math.random() * 3800;
      const shut = reduce.matches
        ? 0
        : Math.max(0, 1 - Math.abs(now - nextBlink - 92) / 91);
      if (shut !== blink) dirty = true;
      blink = shut;
      if (!dirty) return;
      if (customRig)
        drawPortrait(
          c,
          img,
          host,
          jaw,
          round,
          values[0],
          values[1],
          values[2],
          blink,
        );
      else draw(c, img, jaw, round, values[0], values[1], values[2], blink);
      if (canvas.current) canvas.current.dataset.ready = "true";
    }
    img.onload = () => {
      if (!stopped) id = requestAnimationFrame(animate);
    };
    img.src = portraitUrl(host);
    return () => {
      stopped = true;
      cancelAnimationFrame(id);
      c.resetTransform();
    };
  }, [sample, host, box, customRig]);
  return (
    <canvas
      className="sageFace"
      data-mood={mood}
      ref={canvas}
      width={box.w}
      height={box.h}
      style={{
        left: (box.x / 1122) * 100 + "%",
        top: (box.y / 1402) * 100 + "%",
        width: (box.w / 1122) * 100 + "%",
        height: (box.h / 1402) * 100 + "%",
      }}
    />
  );
}
