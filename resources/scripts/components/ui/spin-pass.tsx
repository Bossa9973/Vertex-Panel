"use client";

/**
 * Spin Pass · Louis Studios · https://louisstudios.dev/c/spin-pass
 * Licensed to v•••@gmail.com · License LS-385P-ZXKJ · 2026-12-20
 * License: personal use only (free coins). Your own non-commercial projects; no client or paid work.
 * No sharing, redistribution or resale, and no use in kits, templates, libraries or AI training data.
 * Every copy is traceable to its license. Terms: https://louisstudios.dev/license
 */
import * as React from "react";

/*
 * Spin Pass: an invite pass with ticket notches that turns slowly in 3D. Grab it and flick: it spins
 * with real inertia, then eases back into its slow turn. A pearly foil of tiny marks shifts colour as
 * the angle changes and a soft band of light slides across the face. Everything is drawn in code:
 * CSS 3D for the card, SVG for the marks and a real, scannable QR code.
 */

// The Louis Studios mark (viewBox 337 309 532 544). Replace it with markPath / markViewBox.
const LS_MARK =
  "M466.0 847.5C468.2 847.2 470.5 846.7 472.5 845.8C484.4 840.0 495.5 832.8 507.5 827.3C512.6 825.0 518.1 823.6 523.5 822.3C528.1 821.3 532.8 820.6 537.5 820.3C543.5 820.0 549.5 820.2 555.5 820.7C566.2 821.5 576.8 823.3 587.5 824.3C594.5 825.0 601.5 825.6 608.5 825.6C637.2 825.9 665.8 824.9 694.5 825.3C699.9 825.4 705.2 826.3 710.5 827.3C719.2 829.0 727.7 832.0 736.5 833.3C743.4 834.3 750.5 834.3 757.5 834.3C760.5 834.2 763.5 833.6 766.5 833.0C789.2 828.2 811.9 823.2 834.5 818.0C837.1 817.4 839.6 816.5 842.0 815.5C844.9 814.3 847.9 813.1 850.5 811.3C853.8 808.9 857.0 806.2 859.5 803.0C861.2 800.8 862.1 798.0 862.5 795.3C862.9 792.2 862.3 788.9 861.3 785.9C858.6 778.4 853.3 772.1 849.0 765.5C845.0 759.3 840.3 753.4 837.3 746.7C835.3 742.2 834.0 737.4 833.0 732.5C831.9 727.0 831.5 721.4 831.3 715.8C831.0 708.0 831.8 700.2 831.8 692.5C831.8 686.2 831.5 679.9 830.5 673.7C829.5 667.9 827.9 662.2 825.7 656.8C823.8 652.0 821.2 647.5 818.2 643.3C815.0 638.9 811.3 634.9 807.3 631.3C798.6 623.4 788.1 617.6 777.6 612.4C767.7 607.5 757.3 603.5 747.0 599.6C739.0 596.6 730.9 593.8 723.2 590.2C719.8 588.6 716.5 586.9 713.6 584.6C711.5 582.9 709.4 580.9 708.3 578.5C707.4 576.6 707.2 574.3 707.6 572.2C708.0 569.9 709.1 567.7 710.5 565.9C712.3 563.6 714.7 561.8 717.2 560.4C720.6 558.5 724.4 557.4 728.2 556.8C732.6 556.1 737.2 556.2 741.7 556.7C746.6 557.3 751.4 558.6 756.1 560.2C761.8 562.2 767.2 564.8 772.7 567.3C776.6 569.1 780.6 571.1 784.8 572.0C787.3 572.5 790.0 572.6 792.5 572.0C794.9 571.4 797.1 570.0 798.8 568.2C800.7 566.2 802.0 563.6 802.7 560.9C803.5 557.7 803.4 554.3 802.7 551.0C801.9 547.3 800.3 543.8 798.2 540.6C795.3 536.3 791.6 532.6 787.5 529.4C782.4 525.5 776.7 522.4 770.8 520.0C763.9 517.2 756.6 515.4 749.2 514.4C741.0 513.3 732.6 513.3 724.4 514.2C715.8 515.2 707.3 517.3 699.3 520.6C691.4 523.9 683.9 528.4 677.4 534.0C671.4 539.2 666.3 545.6 662.8 552.7C659.8 558.8 658.2 565.6 657.8 572.4C657.5 578.3 658.3 584.3 660.3 589.9C662.3 595.4 665.6 600.4 669.6 604.6C674.5 609.7 680.4 613.8 686.6 617.2C693.2 620.8 700.2 623.6 707.3 626.0C716.9 629.2 726.8 631.6 736.4 634.7C742.6 636.7 748.8 638.8 754.6 641.9C758.0 643.7 761.3 645.8 764.0 648.6C766.0 650.7 767.6 653.3 768.4 656.1C769.2 658.8 769.2 661.8 768.5 664.5C767.7 667.4 766.0 670.0 763.8 672.0C761.0 674.6 757.5 676.2 753.9 677.2C749.5 678.4 744.8 678.6 740.2 678.3C734.3 677.9 728.5 676.6 722.9 674.8C715.8 672.5 709.0 669.3 702.4 665.8C698.0 663.5 693.6 661.0 688.9 659.4C686.4 658.6 683.7 658.0 681.1 658.4C678.6 658.8 676.2 660.0 674.4 661.8C672.3 663.9 670.9 666.6 670.1 669.4C669.1 672.9 669.0 676.6 669.4 680.2C669.9 684.4 671.2 688.5 673.2 692.2C675.8 697.0 679.5 701.1 683.6 704.6C689.5 709.6 696.4 713.3 703.6 716.1C711.6 719.2 720.0 721.1 728.5 722.0C737.9 723.0 747.5 722.7 756.8 721.0C764.3 719.6 771.6 717.3 778.3 713.6C784.5 710.3 790.1 705.8 794.6 700.4C798.4 695.8 801.4 690.5 803.3 684.8C804.9 679.9 805.6 674.7 805.6 669.6C805.6 666.5 805.4 663.4 805.8 660.3C806.0 658.8 806.4 657.2 807.4 656.1C808.1 655.3 809.1 654.8 810.2 654.8C811.3 654.9 812.3 655.6 813.1 656.4C814.8 658.3 815.7 660.8 816.4 663.2C817.5 667.2 817.9 671.4 818.0 675.5C818.1 680.8 817.4 686.1 816.2 691.3C814.7 697.6 812.4 703.7 809.6 709.6C806.6 715.8 803.0 721.8 799.1 727.5C794.5 734.2 789.4 740.6 783.6 746.4C777.3 752.7 770.3 758.3 762.8 763.1C755.1 768.0 746.7 771.9 738.0 774.8C728.5 778.0 718.6 779.9 708.6 780.8C698.4 781.7 688.1 781.5 677.9 780.4C670.0 779.6 662.2 778.1 654.6 776.0C650.3 774.8 646.0 773.4 641.8 771.7C637.7 770.0 633.6 768.0 630.1 765.2C627.7 763.3 625.6 760.9 624.4 758.1C623.5 756.1 623.2 753.9 623.1 751.7C622.9 747.8 623.4 743.9 623.5 740.0C623.6 735.4 623.1 730.7 621.6 726.4C620.6 723.5 619.0 720.7 616.9 718.5C615.1 716.7 612.7 715.4 610.2 714.9C607.6 714.4 604.8 714.8 602.3 715.7C599.3 716.8 596.6 718.6 594.2 720.7C590.8 723.6 588.0 727.2 585.4 730.9C582.4 735.2 579.8 739.8 576.8 744.1C575.2 746.3 573.4 748.5 571.2 750.1C569.6 751.2 567.7 752.0 565.8 752.0C563.8 752.1 561.8 751.3 560.2 750.1C558.1 748.5 556.6 746.2 555.5 743.8C553.8 740.1 553.0 736.0 552.5 732.0C551.8 726.3 551.8 720.5 551.8 714.8C551.7 654.4 551.9 594.0 551.6 533.6C551.6 504.1 551.6 474.6 551.5 445.1C551.5 423.4 551.6 401.7 551.0 380.0C550.8 372.0 550.4 364.0 549.4 356.1C548.7 350.6 547.6 345.0 545.7 339.8C544.4 336.1 542.6 332.5 540.2 329.4C537.9 326.4 535.0 323.8 531.8 321.7C528.0 319.2 523.8 317.4 519.4 316.2C514.0 314.6 508.4 313.9 502.8 313.6C496.0 313.3 489.1 313.8 482.4 315.0C474.9 316.4 467.5 318.6 460.5 321.9C454.3 324.8 448.3 328.5 443.4 333.3C439.2 337.4 435.8 342.3 433.6 347.7C431.4 353.0 430.6 358.8 430.2 364.5C429.7 372.5 430.0 380.6 430.0 388.6C429.8 458.4 430.2 528.1 429.9 597.9C429.8 628.7 429.5 659.5 429.1 690.3C428.9 703.5 428.6 716.7 427.4 729.9C426.8 736.6 425.9 743.4 424.3 750.0C423.1 754.9 421.4 759.8 418.8 764.1C416.6 767.8 413.6 771.0 410.2 773.6C405.4 777.3 399.9 779.8 394.3 782.0C385.7 785.4 376.6 787.9 368.1 791.6C361.3 794.6 354.6 798.3 349.4 803.6C346.7 806.4 344.4 809.6 343.1 813.2C342.0 816.3 341.6 819.6 342.0 822.8C342.4 826.3 343.7 829.6 345.8 832.3C348.5 835.8 352.3 838.3 356.3 840.1C362.6 843.0 369.4 844.4 376.2 845.3C384.1 846.4 392.0 846.8 400.0 847.1C422.0 847.8 444.0 847.9 466.0 847.5Z";
const LS_VIEWBOX = '337 309 532 544';

/** One row on the front of the pass. */
export interface SpinPassField {
  /** Small caption above the value, for example "DATE". */
  label: string;
  /** The value in large monospaced type, for example "FRI DEC 12". */
  value: string;
}

/** Which face of the pass looks at the viewer. */
export type SpinPassSide = "front" | 'back';

/** One step of a demo choreography: a virtual hand grabs the pass, turns it and lets go. */
export interface SpinPassDemoStep {
  /** Seconds from the start of the loop. */
  at: number;
  /** Put the hand down here: the pass stops and is held at its current angle. */
  grab?: boolean;
  /** While held: degrees turned since the grab, reached at this moment (straight lines in between). */
  turn?: number;
  /** Let go here and throw the pass at this speed in degrees per second (0 lets it go still). */
  release?: number;
}

/** A looping demo choreography for the pass. */
export interface SpinPassDemoScript {
  /** Loop length in seconds. */
  length: number;
  /** Hand steps in time order. */
  steps: SpinPassDemoStep[];
}

export interface SpinPassProps {
  /** Rows on the front of the pass, top to bottom (three fit best). */
  fields?: SpinPassField[];
  /** Text or link encoded in the QR code on the front. An empty string hides the code. */
  link?: string;
  /** Short text in the round badge at the bottom left. */
  badge?: string;
  /** Line beside the badge, usually your site or product name. */
  footer?: string;
  /** Number at the bottom right, for example the pass number. */
  serial?: string;
  /** SVG path data of the mark drawn on the back, in the corner of the front and in the foil. Defaults to the Louis Studios mark. */
  markPath?: string;
  /** viewBox of markPath, as "minX minY width height". */
  markViewBox?: string;
  /** Turn slowly by itself; after a flick the pass eases back into this turn. When off it settles face on. Defaults to true. */
  autoSpin?: boolean;
  /** Gentle front-facing idle tilt (max ±6 deg) instead of full 360° tumbling. */
  gentleIdle?: boolean;
  /** Maximum idle oscillation angle in degrees when gentleIdle is true (defaults to 5.5). */
  maxIdleTilt?: number;
  /** Enable subtle pointer-tracking tilt on fine-pointer desktop devices (max ±6 deg). */
  pointerTilt?: boolean;
  /** Play one diagonal specular shine pass across the front face after landing. */
  shineOnce?: boolean;
  /** Fraction of stage height occupied by the card (defaults to 0.66). */
  cardFill?: number;
  /** Speed of the slow turn in degrees per second. */
  spinSpeed?: number;
  /** How quickly a flick slows down: 1 is the measured feel, 2 stops twice as fast. */
  friction?: number;
  /** Angle the pass starts at, in degrees (0 is face on, positive turns the left edge toward you). */
  defaultAngle?: number;
  /** Face to show (controlled). When it changes the pass turns over to that face. */
  side?: SpinPassSide;
  /** Face to start on when side is not controlled. */
  defaultSide?: SpinPassSide;
  /** Called when the face toward the viewer changes, also while it turns by itself. */
  onSideChange?: (side: SpinPassSide) => void;
  /** Called when the pass is let go with speed, with that speed in degrees per second. */
  onFlick?: (velocity: number) => void;
  /** Self-playing showcase: a virtual hand flicks the pass, catches it and turns it now and then. Pauses while someone interacts. Defaults to false. */
  demo?: boolean;
  /** Custom choreography for demo. Defaults to the built-in flick and catch, a 12 second loop. */
  demoScript?: SpinPassDemoScript;
  /** Stage colour behind the pass. */
  background?: string;
  /** Colour of the card where the light falls on it. */
  cardColor?: string;
  /** Colour of the card between the foil marks, away from the light. */
  groundColor?: string;
  /** Colour of the type, the marks and the QR code. */
  inkColor?: string;
  /** Text colour inside the round badge. */
  badgeTextColor?: string;
  /** Colour of the dashed tear line and the card edge. */
  lineColor?: string;
  /** Foil colours, blended in bands that drift as the pass turns (three to six work best). */
  colors?: string[];
  /** Strength of the band of light that slides across the face, 0 to 1. */
  sheen?: number;
  /** Font for the badge and footer line. */
  font?: string;
  /** Monospaced font for the labels and values. */
  monoFont?: string;
  /** Name read by screen readers. */
  ariaLabel?: string;
  /** Class name for the outer element. */
  className?: string;
  /** Style for the outer element. Give it a size, or it fills its parent (at least 360 px tall). */
  style?: React.CSSProperties;
}

/* ---------------------------------------------------------------- QR code (byte mode, levels M or L) */

const QR_TABLE = {
  M: { ecc: [0, 10, 16, 26, 18, 24, 16, 18, 22, 22], blocks: [0, 1, 1, 1, 2, 2, 4, 4, 4, 5], bits: 0 },
  L: { ecc: [0, 7, 10, 15, 20, 26, 18, 20, 24, 30], blocks: [0, 1, 1, 1, 1, 1, 2, 2, 2, 2], bits: 1 },
};
function gfMul(x: number, y: number) {
  let z = 0;
  for (let i = 7; i >= 0; i--) {
    z = (z << 1) ^ ((z >>> 7) * 0x11d);
    z ^= ((y >>> i) & 1) * x;
  }
  return z & 0xff;
}
function rsDivisor(degree: number) {
  const r = new Array(degree).fill(0);
  r[degree - 1] = 1;
  let root = 1;
  for (let i = 0; i < degree; i++) {
    for (let j = 0; j < r.length; j++) {
      r[j] = gfMul(r[j], root);
      if (j + 1 < r.length) r[j] ^= r[j + 1];
    }
    root = gfMul(root, 0x02);
  }
  return r;
}
function rsRemainder(data: number[], div: number[]) {
  const r = new Array(div.length).fill(0);
  for (const b of data) {
    const f = b ^ (r.shift() as number);
    r.push(0);
    div.forEach((c, i) => (r[i] ^= gfMul(c, f)));
  }
  return r;
}
function rawModules(v: number) {
  let n = (16 * v + 128) * v + 64;
  if (v >= 2) {
    const a = Math.floor(v / 7) + 2;
    n -= (25 * a - 10) * a - 55;
    if (v >= 7) n -= 36;
  }
  return n;
}
/** Encodes text as a QR code (versions 1 to 6). Returns rows of dark (true) and light modules. */
function encodeQr(text: string): boolean[][] {
  let bytes = Array.from(new TextEncoder().encode(text));
  let ver = 0;
  let lvl: 'M' | "L" = "M";
  const fits = (v: number, l: "M" | "L") => 12 + 8 * bytes.length <= (Math.floor(rawModules(v) / 8) - QR_TABLE[l].ecc[v] * QR_TABLE[l].blocks[v]) * 8;
  for (const l of ['M', "L"] as const) {
    for (let v = 1; v <= 6 && !ver; v++) if (fits(v, l)) (ver = v), (lvl = l);
    if (ver) break;
  }
  if (!ver) {
    ver = 6;
    lvl = "L";
    while (!fits(6, 'L')) bytes = bytes.slice(0, -1);
  }
  const T = QR_TABLE[lvl];
  const size = ver * 4 + 17;
  const rawCw = Math.floor(rawModules(ver) / 8);
  const dataCw = rawCw - T.ecc[ver] * T.blocks[ver];
  const bits: number[] = [];
  const put = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1);
  };
  put(4, 4);
  put(bytes.length, 8);
  bytes.forEach((b) => put(b, 8));
  put(0, Math.min(4, dataCw * 8 - bits.length));
  put(0, (8 - (bits.length % 8)) % 8);
  for (let pad = 0xec; bits.length < dataCw * 8; pad ^= 0xec ^ 0x11) put(pad, 8);
  const data: number[] = [];
  for (let i = 0; i < bits.length; i += 8) data.push(bits.slice(i, i + 8).reduce((a, b) => (a << 1) | b, 0));
  // Reed-Solomon blocks, interleaved.
  const nb = T.blocks[ver];
  const el = T.ecc[ver];
  const nShort = nb - (rawCw % nb);
  const shortLen = Math.floor(rawCw / nb);
  const div = rsDivisor(el);
  const blocks: number[][] = [];
  for (let i = 0, k = 0; i < nb; i++) {
    const d = data.slice(k, k + shortLen - el + (i < nShort ? 0 : 1));
    k += d.length;
    const ecc = rsRemainder(d, div);
    if (i < nShort) d.push(0);
    blocks.push(d.concat(ecc));
  }
  const cw: number[] = [];
  for (let i = 0; i < blocks[0].length; i++) blocks.forEach((b, j) => (i !== shortLen - el || j >= nShort) && cw.push(b[i]));
  // Function patterns.
  const m = Array.from({ length: size }, () => new Array<boolean>(size).fill(false));
  const fn = Array.from({ length: size }, () => new Array<boolean>(size).fill(false));
  const set = (x: number, y: number, d: boolean) => {
    m[y][x] = d;
    fn[y][x] = true;
  };
  for (let i = 0; i < size; i++) {
    set(6, i, i % 2 === 0);
    set(i, 6, i % 2 === 0);
  }
  const finder = (cx: number, cy: number) => {
    for (let dy = -4; dy <= 4; dy++)
      for (let dx = -4; dx <= 4; dx++) {
        const x = cx + dx;
        const y = cy + dy;
        const d = Math.max(Math.abs(dx), Math.abs(dy));
        if (x >= 0 && x < size && y >= 0 && y < size) set(x, y, d !== 2 && d !== 4);
      }
  };
  finder(3, 3);
  finder(size - 4, 3);
  finder(3, size - 4);
  if (ver > 1) {
    const al = [6, size - 7];
    al.forEach((ax, i) =>
      al.forEach((ay, j) => {
        if ((i === 0 && j === 0) || (i === 0 && j === 1) || (i === 1 && j === 0)) return;
        for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(ax + dx, ay + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
      })
    );
  }
  const format = (mask: number) => {
    const d = (T.bits << 3) | mask;
    let rem = d;
    for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
    const b = ((d << 10) | rem) ^ 0x5412;
    const bit = (i: number) => ((b >>> i) & 1) !== 0;
    for (let i = 0; i <= 5; i++) set(8, i, bit(i));
    set(8, 7, bit(6));
    set(8, 8, bit(7));
    set(7, 8, bit(8));
    for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i));
    for (let i = 0; i < 8; i++) set(size - 1 - i, 8, bit(i));
    for (let i = 8; i < 15; i++) set(8, size - 15 + i, bit(i));
    set(8, size - 8, true);
  };
  format(0);
  // Codewords in the zigzag.
  let n = 0;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let vert = 0; vert < size; vert++)
      for (let j = 0; j < 2; j++) {
        const x = right - j;
        const y = ((right + 1) & 2) === 0 ? size - 1 - vert : vert;
        if (!fn[y][x] && n < cw.length * 8) {
          m[y][x] = ((cw[n >>> 3] >>> (7 - (n & 7))) & 1) !== 0;
          n++;
        }
      }
  }
  const maskFn = [
    (x: number, y: number) => (x + y) % 2 === 0,
    (_x: number, y: number) => y % 2 === 0,
    (x: number) => x % 3 === 0,
    (x: number, y: number) => (x + y) % 3 === 0,
    (x: number, y: number) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
    (x: number, y: number) => ((x * y) % 2) + ((x * y) % 3) === 0,
    (x: number, y: number) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0,
    (x: number, y: number) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
  ];
  const applyMask = (k: number) => {
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (!fn[y][x] && maskFn[k](x, y)) m[y][x] = !m[y][x];
  };
  const penalty = () => {
    let p = 0;
    let dark = 0;
    for (let a = 0; a < size; a++) {
      let rr = 1;
      let rc = 1;
      for (let b = 0; b < size; b++) {
        if (m[a][b]) dark++;
        if (b > 0) {
          rr = m[a][b] === m[a][b - 1] ? rr + 1 : 1;
          rc = m[b][a] === m[b - 1][a] ? rc + 1 : 1;
          if (rr === 5) p += 3;
          else if (rr > 5) p++;
          if (rc === 5) p += 3;
          else if (rc > 5) p++;
        }
        if (a > 0 && b > 0 && m[a][b] === m[a - 1][b] && m[a][b] === m[a][b - 1] && m[a][b] === m[a - 1][b - 1]) p += 3;
      }
    }
    return p + Math.floor(Math.abs(dark * 20 - size * size * 10) / (size * size)) * 10;
  };
  let best = 0;
  let bestP = Infinity;
  for (let k = 0; k < 8; k++) {
    applyMask(k);
    format(k);
    const p = penalty();
    if (p < bestP) (bestP = p), (best = k);
    applyMask(k);
  }
  applyMask(best);
  format(best);
  return m;
}

/* ---------------------------------------------------------------- motion */

// Measured from the reference: slow turn 42 deg/s; a flick relaxes toward it at 1.4 /s plus 60 deg/s/s of dry friction.
const K1 = 1.40;
const K0 = 60;
const STEP = 1 / 240;
const MAX_SPEED = 2600;

// The built-in demo: the reference's flick, catch and two hand turns, starting 0.6 s in. The second turn is
// solved once so that the 12 s loop closes on itself (five whole turns), which makes the card loop seamless.
const D2: [number, number][] = [
  [76, 0], [77, 2.020], [78, 5.890], [79, 10.04], [80, 13.95], [81, 15.91], [82, 18.240], [83, 18.950], [84, 20.62], [85, 21.50],
  [93, 21.54], [94, 24.040], [95, 38.26], [96, 62.610], [97, 78.44], [98, 99.990], [99, 103.290],
];
function demoSteps(gain: number, fps = 30): SpinPassDemoStep[] {
  const s: SpinPassDemoStep[] = [
    { at: 18 / fps, grab: true },
    { at: 19 / fps, turn: 0 },
    { at: 20 / fps, turn: 56.940 },
    { at: 21 / fps, turn: 116.480, release: 1760 },
    { at: 74 / fps, grab: true },
  ];
  D2.forEach(([f, v]) => s.push({ at: f / fps, turn: f >= 94 ? 21.540 + (v - 21.54) * gain : v }));
  s.push({ at: 104 / fps, turn: 21.54 + (103.290 - 21.54) * gain, release: 85 });
  return s;
}

type Sim = {
  th: number;
  w: number;
  held: boolean;
  grabTh: number;
  holdTh: number;
  grabAt: number;
  turns: SpinPassDemoStep[] | null;
  target: number | null;
  restUntil: number;
  settle: boolean;
  t: number;
};

function newSim(th: number, w: number): Sim {
  return { th, w, held: false, grabTh: th, holdTh: th, grabAt: 0, turns: null, target: null, restUntil: 0, settle: false, t: 0 };
}

type Params = { idle: number; k1: number; k0: number; autoSpin: boolean; side: SpinPassSide | null };

function settleTarget(th: number, w: number, side: SpinPassSide | null) {
  const period = side ? 360 : 180;
  const off = side === "back" ? 180 : 0;
  const x = (th - off) / period;
  const k = w > 25 ? Math.ceil(x) : w < -25 ? Math.floor(x) : Math.round(x);
  return k * period + off;
}

function physics(s: Sim, p: Params, h: number) {
  if (s.held) {
    s.th = s.holdTh;
    s.w = 0;
    return;
  }
  if (s.target !== null) {
    const K = 110;
    const C = 2 * Math.sqrt(K) * 0.620;
    s.w += (-K * (s.th - s.target) - C * s.w) * h;
    s.th += s.w * h;
    if (Math.abs(s.th - s.target) < 0.030 && Math.abs(s.w) < 1.50) {
      s.th = s.target;
      s.w = 0;
      if (p.autoSpin) {
        s.target = null;
        s.restUntil = s.t + 1.40;
      }
    }
    return;
  }
  const wi = p.autoSpin && s.t >= s.restUntil ? p.idle : 0;
  let d = (s.w - wi) * Math.exp(-p.k1 * h);
  const f = p.k0 * h;
  d = Math.abs(d) <= f ? 0 : d - Math.sign(d) * f;
  s.w = wi + d;
  s.th += s.w * h;
  if (!p.autoSpin && s.settle && Math.abs(s.w) < 160) {
    s.target = settleTarget(s.th, s.w, p.side);
    s.settle = false;
  }
}

function turnAt(s: Sim, t: number) {
  const pts = s.turns || [];
  let t0 = s.grabAt;
  let v0 = 0;
  for (const q of pts) {
    if (q.at >= t) {
      const span = q.at - t0;
      return span <= 1e-9 ? q.turn! : v0 + ((q.turn! - v0) * (t - t0)) / span;
    }
    t0 = q.at;
    v0 = q.turn!;
  }
  return v0;
}

/** Runs the hand script from tPrev (exclusive) to t (inclusive) on the sim. */
function hand(s: Sim, steps: SpinPassDemoStep[], tPrev: number, t: number) {
  for (let i = 0; i < steps.length; i++) {
    const q = steps[i];
    if (q.at <= tPrev || q.at > t) continue;
    if (q.grab) {
      s.held = true;
      s.target = null;
      s.grabTh = s.th;
      s.holdTh = s.th;
      s.grabAt = q.at;
      const next: SpinPassDemoStep[] = [];
      for (let j = i + 1; j < steps.length; j++) {
        if (steps[j].grab) break;
        if (typeof steps[j].turn === "number") next.push(steps[j]);
        if (typeof steps[j].release === 'number') break;
      }
      s.turns = next;
    }
    if (typeof q.release === 'number' && s.held) {
      s.holdTh = s.grabTh + (typeof q.turn === "number" ? q.turn : turnAt(s, q.at));
      s.th = s.holdTh;
      s.held = false;
      s.w = q.release;
      s.turns = null;
    }
  }
  if (s.held && s.turns) s.holdTh = s.grabTh + turnAt(s, t);
}

let builtIn: SpinPassDemoScript | null = null;
function defaultScript(): SpinPassDemoScript {
  if (builtIn) return builtIn;
  const P: Params = { idle: 42, k1: K1, k0: K0, autoSpin: true, side: null };
  const run = (gain: number) => {
    const steps = demoSteps(gain);
    const s = newSim(0, 42);
    const n = Math.round(12 / STEP);
    for (let i = 1; i <= n; i++) {
      const t = i / 240;
      hand(s, steps, (i - 1) / 240, t);
      s.t = t;
      physics(s, P, STEP);
    }
    return s.th;
  };
  let lo = 0.5;
  let hi = 4;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (run(mid) < 1800) lo = mid;
    else hi = mid;
  }
  builtIn = { length: 12, steps: demoSteps((lo + hi) / 2) };
  return builtIn;
}

/* ---------------------------------------------------------------- component */

const DEFAULT_FIELDS: SpinPassField[] = [
  { label: "DATE", value: "FRI DEC 12" },
  { label: 'TIME', value: "7:30 PM GMT+1:00" },
  { label: "USERNAME", value: 'LOUIS.STUDIOS' },
];
const DEFAULT_COLORS = ["#ecc94a", "#f0a862", "#f095ba", "#e18ada", "#b893f2"];
const RATIO = 1.3280; // card height / width, measured
const PAD = 2;
const BAND = 1.20; // foil band period in card widths
const DRIFT = (3 * BAND) / 360; // three periods per turn
const BAND_DX = 0.8660; // band direction on the face: 30 degrees below horizontal
const BAND_DY = 0.5;
// The foil layer sits up and left of the card by one band period; this is where its gradient starts, measured
// along the band direction from the card's top left corner.
const rainBox = (W: number, H: number) => ({ left: -(BAND * W * BAND_DX + 4), top: -(BAND * W * BAND_DY + 4), width: W * (1 + BAND * BAND_DX) + 12, height: H + BAND * W * BAND_DY + 12 });
function rainOrigin(W: number, H: number) {
  const b = rainBox(W, H);
  const L = b.width * BAND_DX + b.height * BAND_DY;
  const cx = b.left + b.width / 2;
  const cy = b.top + b.height / 2;
  return (cx - (L / 2) * BAND_DX) * BAND_DX + (cy - (L / 2) * BAND_DY) * BAND_DY;
}

function hexToRgb(c: string): [number, number, number] {
  const m = c.trim().match(/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (!m) {
    const r = c.match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/i);
    return r ? [+r[1], +r[2], +r[3]] : [255, 255, 255];
  }
  let h = m[1];
  if (h.length === 3) h = h.split("").map((x) => x + x).join("");
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}
const rgba = (c: string, a: number) => {
  const [r, g, b] = hexToRgb(c);
  return `rgba(${r}, ${g}, ${b}, ${a})`;
};

function cardPath(W: number, H: number) {
  const r = 0.034 * W;
  const R = 0.057 * W;
  const c = W / 2;
  const o = PAD;
  const f = (n: number) => n.toFixed(2);
  return (
    `M${f(o + r)} ${f(o)}H${f(o + c - R)}A${f(R)} ${f(R)} 0 0 0 ${f(o + c + R)} ${f(o)}H${f(o + W - r)}` +
    `A${f(r)} ${f(r)} 0 0 1 ${f(o + W)} ${f(o + r)}V${f(o + H - r)}A${f(r)} ${f(r)} 0 0 1 ${f(o + W - r)} ${f(o + H)}` +
    `H${f(o + c + R)}A${f(R)} ${f(R)} 0 0 0 ${f(o + c - R)} ${f(o + H)}H${f(o + r)}A${f(r)} ${f(r)} 0 0 1 ${f(o)} ${f(o + H - r)}` +
    `V${f(o + r)}A${f(r)} ${f(r)} 0 0 1 ${f(o + r)} ${f(o)}Z`
  );
}

function tileUri(path: string, viewBox: string) {
  const [x, y, w, h] = viewBox.split(/[\s,]+/).map(Number);
  const s = 60 / Math.max(w, h);
  const tx = (100 - w * s) / 2;
  const ty = (100 - h * s) / 2;
  const svg =
    `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'>` +
    `<path transform='translate(${tx.toFixed(2)} ${ty.toFixed(2)}) scale(${s.toFixed(5)}) translate(${-x} ${-y})' d='${path}' fill='none' stroke='#000' stroke-width='${(4.60 / s).toFixed(1)}' stroke-linejoin='round'/></svg>`; // ls:keep (a mask: only its alpha counts)
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

const css = `
.lsp-root{position:relative;overflow:hidden;isolation:isolate;touch-action:pan-y;cursor:grab;-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none;outline:none}
.lsp-root:active{cursor:grabbing}
.lsp-root:focus-visible .lsp-ring{opacity:1}
.lsp-ring{position:absolute;inset:6px;border-radius:14px;box-shadow:0 0 0 2px var(--lsp-ring);opacity:0;transition:opacity .2s;pointer-events:none}
.lsp-face{position:absolute;backface-visibility:hidden;-webkit-backface-visibility:hidden;overflow:hidden}
.lsp-face *{box-sizing:border-box}
.lsp-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
@keyframes lsp-shine-pass{0%{transform:translate3d(-140%,0,0) skewX(-24deg);opacity:0}18%{opacity:.85}82%{opacity:.75}100%{transform:translate3d(240%,0,0) skewX(-24deg);opacity:0}}
.lsp-shine-sweep{position:absolute;inset:-10%;width:48%;background:linear-gradient(90deg,transparent 0%,rgba(255,255,255,0.68) 50%,transparent 100%);pointer-events:none;opacity:0;animation:lsp-shine-pass 0.78s cubic-bezier(0.22,1,0.36,1) 0.42s 1 forwards}
@media (prefers-reduced-motion: reduce){.lsp-shine-sweep{display:none}}
`;

export function SpinPass({
  fields = DEFAULT_FIELDS,
  link = "https://louisstudios.dev",
  badge = 'LS',
  footer = "louisstudios.dev",
  serial = "#0042", // ls:keep
  markPath = LS_MARK,
  markViewBox = LS_VIEWBOX,
  autoSpin = true,
  gentleIdle = false,
  maxIdleTilt = 5.5,
  pointerTilt = false,
  shineOnce = false,
  cardFill = 0.66,
  spinSpeed = 42,
  friction = 1,
  defaultAngle = 20,
  side,
  defaultSide = 'front',
  onSideChange,
  onFlick,
  demo = false,
  demoScript,
  background = "#000000",
  cardColor = "#fffcff",
  groundColor = "#cbc6cb",
  inkColor = "#0b0b0c",
  badgeTextColor = "#ffffff",
  lineColor = "#cfccd2",
  colors = DEFAULT_COLORS,
  sheen = 1,
  font = '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Inter", "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
  monoFont = 'ui-monospace, "SF Mono", SFMono-Regular, Menlo, "Roboto Mono", Consolas, "Liberation Mono", monospace',
  ariaLabel = "Invite pass",
  className,
  style,
}: SpinPassProps) {
  const rootRef = React.useRef<HTMLDivElement>(null);
  const sceneRef = React.useRef<HTMLDivElement>(null);
  const faceRefs = [React.useRef<HTMLDivElement>(null), React.useRef<HTMLDivElement>(null)];
  const glowRefs = [React.useRef<HTMLDivElement>(null), React.useRef<HTMLDivElement>(null)];
  const rainRefs = [React.useRef<HTMLDivElement>(null), React.useRef<HTMLDivElement>(null)];
  const shadeRefs = [React.useRef<HTMLDivElement>(null), React.useRef<HTMLDivElement>(null)];
  const liveRef = React.useRef<HTMLSpanElement>(null);
  const uid = React.useId().replace(/:/g, "");
  const [box, setBox] = React.useState({ w: 0, h: 0 });
  const [reduced, setReduced] = React.useState(false);

  const startTh = defaultAngle + ((side ?? defaultSide) === 'back' ? 180 : 0);
  const sim = React.useRef<Sim>(newSim(startTh, autoSpin ? spinSpeed : 0));
  const live = React.useRef({
    params: { idle: spinSpeed, k1: K1 * friction, k0: K0 * friction, autoSpin, side: side ?? null } as Params,
    gentleIdle,
    maxIdleTilt: Math.min(6, Math.max(0, maxIdleTilt)),
    pointerTilt,
    hovering: false,
    hoverTargetX: 0,
    hoverTargetY: 0,
    hoverX: 0,
    hoverY: 0,
    demo,
    script: demoScript || null,
    demoN: 0,
    userAt: -1e9,
    side: (Math.cos((startTh * Math.PI) / 180) >= 0 ? "front" : 'back') as SpinPassSide,
    onSideChange,
    onFlick,
    wake: () => {},
    reduced: false,
    grabX: 0,
    pid: -1,
    samples: [] as { t: number; th: number }[],
  });
  const L = live.current;
  L.params = { idle: spinSpeed, k1: K1 * Math.max(0.05, friction), k0: K0 * Math.max(0.050, friction), autoSpin: autoSpin && !gentleIdle && !reduced, side: side ?? null };
  L.gentleIdle = gentleIdle && !reduced;
  L.maxIdleTilt = Math.min(6, Math.max(0, maxIdleTilt));
  L.pointerTilt = pointerTilt && !reduced;
  L.demo = demo && !reduced;
  L.script = demoScript || null;
  L.onSideChange = onSideChange;
  L.onFlick = onFlick;
  L.reduced = reduced;

  // Size: the card is cardFill of the stage height, or 86% of its width, whichever is smaller.
  React.useLayoutEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const read = () => setBox({ w: el.clientWidth, h: el.clientHeight });
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  React.useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!mq) return;
    const on = () => setReduced(mq.matches);
    on();
    mq.addEventListener?.('change', on);
    return () => mq.removeEventListener?.('change', on);
  }, []);

  const H = Math.max(0, Math.min(box.h * cardFill, box.w * 0.86 * RATIO));
  const W = H / RATIO;
  const thick = Math.max(1.5, W * 0.0060);

  // Paint one frame from the sim: card transform, then light, foil and shade on the face toward the viewer.
  const paint = React.useCallback(
    (th: number, tiltX = 0) => {
      const scene = sceneRef.current;
      if (!scene || !W) return;
      scene.style.transform =
        Math.abs(tiltX) > 0.01
          ? `rotateX(${tiltX.toFixed(3)}deg) rotateY(${th.toFixed(3)}deg)`
          : `rotateY(${th.toFixed(3)}deg)`;
      const rad = (th * Math.PI) / 180;
      const sn = Math.sin(rad);
      const front = Math.cos(rad) >= 0;
      const i = front ? 0 : 1;
      const sl = front ? -sn : sn; // light position in the face's own x, -1..1 per unit of sin
      const gx = 0.5 + 0.8 * sl;
      const g = glowRefs[i].current;
      if (g) g.style.transform = `translate3d(${((gx - 1.10) * W).toFixed(2)}px,0,0)`;
      const r = rainRefs[i].current;
      if (r) {
        const per = BAND * W;
        const s0 = ((front ? 0.60 : 0.0250) - DRIFT * th) * W;
        const t = ((((s0 - rainOrigin(W, H)) % per) + per) % per);
        r.style.transform = `translate3d(${(t * BAND_DX).toFixed(2)}px,${(t * BAND_DY).toFixed(2)}px,0)`;
      }
      const sh = shadeRefs[i].current;
      if (sh) {
        sh.style.opacity = (Math.min(1, Math.abs(sn) * 1.150) * 0.55).toFixed(3);
        sh.style.transform = `scaleX(${sl < 0 ? 1 : -1})`;
      }
      const sideNow: SpinPassSide = front ? 'front' : 'back';
      if (sideNow !== L.side) {
        L.side = sideNow;
        L.onSideChange?.(sideNow);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [W]
  );

  // The loop: fixed 1/240 s steps, paused off screen and in hidden tabs.
  React.useEffect(() => {
    const root = rootRef.current;
    if (!root || !W) return;
    let raf = 0;
    let last = -1;
    let acc = 0;
    let visible = true;
    let running = false;
    const s = sim.current;
    const frame = (now: number) => {
      raf = 0;
      const t = now / 1000;
      if (last < 0) last = t;
      acc += Math.min(0.1, Math.max(0, t - last));
      last = t;
      while (acc >= STEP) {
        acc -= STEP;
        const tn = s.t + STEP;
        if (L.demo && (s.turns || (!s.held && tn - L.userAt > 6))) {
          const sc = L.script || defaultScript();
          const len = Math.max(1, Math.round(sc.length * 240));
          const n0 = L.demoN;
          L.demoN = n0 + 1;
          hand(s, sc.steps, n0 / 240, L.demoN / 240);
          if (L.demoN >= len) L.demoN = 0;
        }
        s.t = tn;
        physics(s, L.params, STEP);
      }
      if (!s.held && Math.abs(s.th) > 7200) {
        const k = Math.trunc(s.th / 360) * 360;
        s.th -= k;
        s.grabTh -= k;
        s.holdTh -= k;
        if (s.target !== null) s.target -= k;
      }
      const baseTh = s.th + (s.held ? 0 : s.w * acc);
      let displayTh = baseTh;
      let displayTiltX = 0;

      if (!s.held && s.target === null && Math.abs(s.w) < 0.05) {
        if (L.pointerTilt) {
          const targetY = L.hovering ? L.hoverTargetY : 0;
          const targetX = L.hovering ? L.hoverTargetX : 0;
          L.hoverY += (targetY - L.hoverY) * 0.14;
          L.hoverX += (targetX - L.hoverX) * 0.14;
          displayTiltX = L.hoverX;
        } else {
          L.hoverX = 0;
          L.hoverY = 0;
        }
        const idleOffset =
          L.gentleIdle && !L.hovering
            ? Math.sin(s.t * 0.98) * L.maxIdleTilt
            : 0;
        displayTh = baseTh + idleOffset + L.hoverY;
      }

      paint(displayTh, displayTiltX);
      const hoverMoving =
        L.pointerTilt &&
        (L.hovering || Math.abs(L.hoverX) > 0.02 || Math.abs(L.hoverY) > 0.02);
      const moving =
        s.held ||
        s.target !== null ||
        Math.abs(s.w) > 0.001 ||
        L.params.autoSpin ||
        L.gentleIdle ||
        hoverMoving ||
        L.demo;
      if (visible && moving && !document.hidden) raf = requestAnimationFrame(frame);
      else running = false;
    };
    const start = () => {
      if (raf || !visible || document.hidden) return;
      running = true;
      last = -1;
      raf = requestAnimationFrame(frame);
    };
    L.wake = start;
    paint(s.th);
    start();
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) start();
      else if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
        running = false;
      }
    });
    io.observe(root);
    const vis = () => {
      if (document.hidden && raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      } else start();
    };
    document.addEventListener("visibilitychange", vis);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", vis);
      if (raf) cancelAnimationFrame(raf);
      void running;
      L.wake = () => {};
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [W, paint]);

  React.useEffect(() => {
    L.wake();
  }, [autoSpin, demo, reduced, spinSpeed, friction, L]);

  React.useEffect(() => {
    if (!side) return;
    const s = sim.current;
    if (side === L.side && !s.held) return;
    s.held = false;
    s.target = settleTarget(s.th, s.w >= 0 ? 100 : -100, side);
    L.wake();
  }, [side, L]);

  React.useEffect(() => {
    if (!reduced) return;
    const s = sim.current;
    s.w = 0;
    L.wake();
  }, [reduced, L]);

  const touchUser = () => {
    L.userAt = sim.current.t;
    L.demoN = 0;
    if (sim.current.held && sim.current.turns) {
      sim.current.held = false;
      sim.current.turns = null;
    }
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || L.pid !== -1) return;
    const s = sim.current;
    touchUser();
    L.pid = e.pointerId;
    L.grabX = e.clientX;
    s.held = true;
    s.turns = null;
    s.target = null;
    s.grabTh = s.th;
    s.holdTh = s.th;
    L.samples = [{ t: performance.now(), th: s.th }];
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* capture is optional */
    }
    L.wake();
  };
  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerId !== L.pid) {
      if (L.pointerTilt && e.pointerType === 'mouse' && L.pid === -1 && rootRef.current) {
        const rect = rootRef.current.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
          const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
          L.hovering = true;
          L.hoverTargetY = Math.max(-6, Math.min(6, nx * 6));
          L.hoverTargetX = Math.max(-4.5, Math.min(4.5, -ny * 4.5));
          L.wake();
        }
      }
      return;
    }
    const s = sim.current;
    const gain = 200 / Math.max(120, W);
    s.holdTh = s.grabTh + (e.clientX - L.grabX) * gain;
    const now = performance.now();
    L.samples.push({ t: now, th: s.holdTh });
    while (L.samples.length > 2 && now - L.samples[0].t > 100) L.samples.shift();
    L.userAt = s.t;
  };
  const onPointerLeave = () => {
    if (!L.pointerTilt) return;
    L.hovering = false;
    L.hoverTargetX = 0;
    L.hoverTargetY = 0;
    L.wake();
  };
  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerId !== L.pid) return;
    L.pid = -1;
    const s = sim.current;
    const now = performance.now();
    const sm = L.samples.filter((q) => now - q.t <= 90);
    let v = 0;
    if (sm.length >= 2 && now - sm[sm.length - 1].t < 60) {
      const a = sm[0];
      const b = sm[sm.length - 1];
      v = ((b.th - a.th) / Math.max(16, b.t - a.t)) * 1000;
    }
    v = Math.max(-MAX_SPEED, Math.min(MAX_SPEED, v));
    s.th = s.holdTh;
    s.held = false;
    s.settle = true;
    if (L.reduced) {
      s.w = 0;
      s.target = settleTarget(s.th, v, L.params.side);
    } else s.w = v;
    if (Math.abs(v) > 200) L.onFlick?.(v);
    L.userAt = s.t;
    L.wake();
  };

  const announce = (msg: string) => {
    if (liveRef.current) liveRef.current.textContent = msg;
  };
  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const s = sim.current;
    const k = e.key;
    if (!['ArrowLeft', "ArrowRight", "Enter", ' ', 'Home', 'End'].includes(k)) return;
    e.preventDefault();
    touchUser();
    s.held = false;
    if (k === 'ArrowLeft' || k === "ArrowRight") {
      const dir = k === "ArrowRight" ? 1 : -1;
      if (L.reduced) {
        s.target = settleTarget(s.th + dir * 100, dir, null);
      } else {
        s.target = null;
        const v = dir * (e.shiftKey ? 1500 : 720);
        s.w = (Math.sign(s.w) === dir ? s.w : 0) + v;
        s.w = Math.max(-MAX_SPEED, Math.min(MAX_SPEED, s.w));
        s.settle = true;
        L.onFlick?.(s.w);
      }
    } else {
      const want: SpinPassSide = k === "Home" ? 'front' : k === 'End' ? 'back' : L.side === "front" ? 'back' : "front";
      s.target = settleTarget(s.th + (s.w >= 0 ? 1 : -1) * 0.0010, s.w >= 0 ? 1 : -1, want);
      if (k === "Enter" || k === ' ') s.target = settleTarget(s.th + (s.w >= 0 ? 90 : -90), s.w >= 0 ? 1 : -1, want);
      announce(want === "front" ? "Front of the pass" : "Back of the pass");
    }
    L.wake();
  };

  /* ---------- static drawing ---------- */
  const qr = React.useMemo(() => (link ? encodeQr(link) : null), [link]);
  const qrPath = React.useMemo(() => {
    if (!qr) return "";
    let d = "";
    qr.forEach((row, y) => row.forEach((on, x) => on && (d += `M${x} ${y}h1v1h-1z`)));
    return d;
  }, [qr]);
  const tile = React.useMemo(() => tileUri(markPath, markViewBox), [markPath, markViewBox]);
  const clip = W ? `path("${cardPath(W, H)}")` : undefined;
  const pal = colors.length ? colors : DEFAULT_COLORS;
  const per = BAND * W;
  const ramp = [...pal, ...pal.slice(0, -1).reverse()];
  const rain = `repeating-linear-gradient(120deg, ${ramp.map((c, i) => `${c} ${((i / (ramp.length - 1)) * per).toFixed(1)}px`).join(", ")})`;
  const rb = rainBox(W, H);
  const fsL = Math.max(11, W * 0.041);
  const fsV = Math.max(16, W * 0.090);
  const fsF = Math.max(12, W * 0.043);
  const capTop = (y: number, fs: number) => y - 0.1450 * fs;
  const rowsY = [
    [0.098, 0.150],
    [0.270, 0.322],
    [0.444, 0.496],
  ];

  const faceBase = (i: number): React.CSSProperties => ({
    left: -PAD,
    top: -PAD,
    width: W + PAD * 2,
    height: H + PAD * 2,
    clipPath: clip,
    WebkitClipPath: clip,
    background: groundColor,
    transform: `${i ? "rotateY(180deg) " : ""}translateZ(${(thick / 2).toFixed(2)}px)`,
  });
  const layer = (i: number) => (
    <>
      <div
        style={{
          position: "absolute",
          inset: 0,
          WebkitMaskImage: tile,
          maskImage: tile,
          WebkitMaskSize: `${(W * 0.04550).toFixed(2)}px`,
          maskSize: `${(W * 0.0455).toFixed(2)}px`,
          WebkitMaskPosition: `${PAD}px ${PAD}px`,
          maskPosition: `${PAD}px ${PAD}px`,
          overflow: "hidden",
        }}
      >
        <div ref={rainRefs[i]} style={{ position: 'absolute', left: PAD + rb.left, top: PAD + rb.top, width: rb.width, height: rb.height, background: rain }} />
      </div>
      <div
        ref={glowRefs[i]}
        style={{
          position: 'absolute',
          left: PAD,
          top: PAD + 0.50 * H - H,
          width: W * 2.20,
          height: H * 2,
          opacity: Math.max(0, Math.min(1, sheen)),
          background: `radial-gradient(${(W * 0.6).toFixed(1)}px ${(H * 0.860).toFixed(1)}px at 50% 50%, ${cardColor} 0%, ${cardColor} 58%, ${rgba(cardColor, 0.750)} 72%, ${rgba(cardColor, 0.25)} 88%, ${rgba(cardColor, 0)} 100%)`,
        }}
      />
      <div
        ref={shadeRefs[i]}
        style={{
          position: "absolute",
          inset: 0,
          opacity: 0,
          background: `linear-gradient(90deg, ${rgba(inkColor, 0)} 0%, ${rgba(inkColor, 0)} 30%, ${rgba(inkColor, 0.24)} 100%)`,
        }}
      />
      {/* High-contrast readability veil over the dotted/logo foil pattern on the front face (stronger on right half) */}
      {i === 0 && (
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            inset: 0,
            pointerEvents: "none",
            background: `linear-gradient(90deg, ${rgba(cardColor, 0.42)} 0%, ${rgba(cardColor, 0.68)} 52%, ${rgba(cardColor, 0.80)} 100%)`,
          }}
        />
      )}
      {i === 0 && shineOnce && <div aria-hidden="true" className="lsp-shine-sweep" />}
      <div
        style={{
          position: "absolute",
          left: PAD,
          width: W,
          top: PAD + 0.7850 * H,
          height: Math.max(1, W * 0.00260),
          background: `repeating-linear-gradient(90deg, ${lineColor} 0 ${(W * 0.0160).toFixed(1)}px, transparent ${(W * 0.016).toFixed(1)}px ${(W * 0.027).toFixed(1)}px)`,
        }}
      />
    </>
  );
  const mark = (size: number, cx: number, cy: number) => {
    const [, , vw, vh] = markViewBox.split(/[\s,]+/).map(Number);
    const h = size;
    const w = (size * vw) / vh;
    return (
      <svg viewBox={markViewBox} width={w} height={h} style={{ position: 'absolute', left: PAD + cx - w / 2, top: PAD + cy - h / 2, overflow: "visible" }} aria-hidden='true'>
        <path d={markPath} fill={inkColor} />
      </svg>
    );
  };

  const rootStyle: React.CSSProperties = {
    width: "100%",
    height: '100%',
    minHeight: 360,
    background,
    perspective: `${(W * 2.98).toFixed(1)}px`,
    perspectiveOrigin: '50% 50%',
    ["--lsp-ring" as string]: rgba(cardColor, 0.85),
    ...style,
  };
  const hint = `${uid}-hint`;

  return (
    <div
      ref={rootRef}
      className={`lsp-root${className ? " " + className : ""}`}
      style={rootStyle}
      role="group"
      aria-roledescription="invite pass"
      aria-label={ariaLabel}
      aria-describedby={hint}
      tabIndex={0}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onLostPointerCapture={onPointerUp}
      onKeyDown={onKeyDown}
    >
      <style>{css}</style>
      {W > 0 && (
        <div
          ref={sceneRef}
          style={{
            position: "absolute",
            left: '50%',
            top: '50%',
            width: W,
            height: H,
            marginLeft: -W / 2,
            marginTop: -H / 2,
            transformStyle: "preserve-3d",
            transform: `rotateY(${sim.current.th}deg)`,
          }}
        >
          {/* edges */}
          {[-1, 1].map((d) => (
            <div
              key={d}
              aria-hidden='true'
              style={{
                position: 'absolute',
                left: (W - thick) / 2,
                top: 0.034 * W,
                width: thick,
                height: H - 0.068 * W,
                background: lineColor,
                transform: `translateX(${((d * W) / 2).toFixed(2)}px) rotateY(90deg)`,
              }}
            />
          ))}
          {/* front */}
          <div ref={faceRefs[0]} className="lsp-face" style={faceBase(0)}>
            {layer(0)}
            {fields.slice(0, 3).map((f, i) => (
              <React.Fragment key={i}>
                <div
                  style={{
                    position: "absolute",
                    left: PAD + 0.0780 * W,
                    top: PAD + capTop(rowsY[i][0] * H, fsL),
                    fontFamily: monoFont,
                    fontSize: fsL,
                    fontWeight: 700,
                    letterSpacing: W * 0.0024,
                    lineHeight: 1,
                    whiteSpace: "nowrap",
                    color: rgba(inkColor, 0.78),
                  }}
                >
                  {f.label}
                </div>
                <div
                  style={{
                    position: 'absolute',
                    left: PAD + 0.07650 * W,
                    top: PAD + capTop(rowsY[i][1] * H, fsV),
                    maxWidth: i === 0 ? W * 0.68 : W * 0.84,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    fontFamily: monoFont,
                    fontSize: f.value.length > 15 ? Math.max(14, fsV * 0.82) : fsV,
                    fontWeight: 600,
                    letterSpacing: '-0.02em',
                    lineHeight: 1.05,
                    whiteSpace: 'nowrap',
                    color: inkColor,
                  }}
                >
                  {f.value}
                </div>
              </React.Fragment>
            ))}
            {mark(0.130 * W, 0.861 * W, 0.160 * H)}
            {qr && (
              <svg
                viewBox={`0 0 ${qr.length} ${qr.length}`}
                width={0.1410 * W}
                height={0.141 * W}
                shapeRendering="crispEdges"
                style={{ position: "absolute", left: PAD + 0.0815 * W, top: PAD + 0.6050 * H }}
                role='img'
                aria-label={`QR code: ${link}`}
              >
                <path d={qrPath} fill={inkColor} />
              </svg>
            )}
            <div
              style={{
                position: 'absolute',
                left: PAD + 0.122 * W - 0.0455 * W,
                top: PAD + 0.8710 * H - 0.0455 * W,
                width: 0.0910 * W,
                height: 0.091 * W,
                borderRadius: '50%',
                background: inkColor,
                color: badgeTextColor,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontFamily: font,
                fontWeight: 800,
                fontSize: Math.max(11, W * 0.050),
                letterSpacing: -0.04 * W * 0.05,
              }}
            >
              {badge}
            </div>
            <div
              style={{
                position: "absolute",
                left: PAD + 0.213 * W,
                top: PAD + 0.871 * H,
                transform: "translateY(-50%)",
                maxWidth: Math.max(0, W * (1 - 0.072 - 0.2130 - 0.0350) - serial.length * 0.62 * fsL),
                overflow: "hidden",
                textOverflow: "ellipsis",
                padding: "0.2em 0",
                fontFamily: font,
                fontWeight: 600,
                fontSize: fsF,
                lineHeight: 1,
                whiteSpace: "nowrap",
                color: inkColor,
              }}
            >
              {footer}
            </div>
            <div
              style={{
                position: "absolute",
                right: PAD + 0.0720 * W,
                top: PAD + 0.8660 * H,
                transform: "translateY(-50%)",
                fontFamily: monoFont,
                fontWeight: 500,
                fontSize: fsL,
                lineHeight: 1,
                whiteSpace: "nowrap",
                color: inkColor,
              }}
            >
              {serial}
            </div>
          </div>
          {/* back */}
          <div ref={faceRefs[1]} className="lsp-face" style={faceBase(1)} aria-hidden="true">
            {layer(1)}
            {mark(0.32 * H, 0.5 * W, 0.415 * H)}
          </div>
        </div>
      )}
      <span className="lsp-ring" aria-hidden="true" />
      <span id={hint} className="lsp-sr">
        Drag or use the arrow keys to spin it. Enter turns it over.
      </span>
      <span ref={liveRef} className="lsp-sr" aria-live="polite" />
    </div>
  );
}

export default SpinPass;
