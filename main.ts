// Thursday 3 December 2026 — the world's news in one image.
//
// A code-drawn newspaper front page. Node 22, standard library only:
// a software rasterizer, a built-in 5x7 bitmap font and a minimal PNG
// encoder (node:zlib). No network, no randomness, no system fonts, no
// date or time read at run time, so two runs write byte-identical files.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// The picture: masthead naming Thursday, 3 December 2026, one lead
// story (Kim Jong Un heads home after his first state visit to China),
// four story cells (Hong Kong fire toll 159; Senate sends the Epstein
// files bill to Trump; US military aid to Syria; Lebanon-Israel direct
// talks) and an "also in brief" strip. Every story was reported on
// 3 December 2026; see NEWS_SOURCES.md.

import { chmodSync, mkdirSync, writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { join } from 'node:path';

const W = 1024;
const H = 1024;

// ---- palette ----
const PAPER: RGB = [248, 244, 232];
const INK: RGB = [17, 17, 17];
const RED: RGB = [176, 30, 36];
const BLUE: RGB = [29, 78, 137];
const GREY: RGB = [96, 96, 90];
const LIGHT: RGB = [238, 231, 214];
const GOLD: RGB = [232, 184, 32];
const WHITE: RGB = [255, 255, 255];

type RGB = [number, number, number];

// ---- 5x7 bitmap font (uppercase only; input is upper-cased) ----
// Each glyph is 7 rows of 5 bits, '1' = ink. Written from scratch.
const FONT: Record<string, string[]> = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01110', '10001', '10000', '10000', '10000', '10001', '01110'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01110', '10001', '10000', '10111', '10001', '10001', '01111'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['01110', '00100', '00100', '00100', '00100', '00100', '01110'],
  J: ['00111', '00010', '00010', '00010', '00010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  '0': ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  '3': ['11111', '00010', '00100', '00010', '00001', '10001', '01110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  '6': ['00110', '01000', '10000', '11110', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
  '.': ['00000', '00000', '00000', '00000', '00000', '01100', '01100'],
  ',': ['00000', '00000', '00000', '00000', '01100', '00100', '01000'],
  ':': ['00000', '01100', '01100', '00000', '01100', '01100', '00000'],
  ';': ['00000', '01100', '01100', '00000', '01100', '00100', '01000'],
  '!': ['00100', '00100', '00100', '00100', '00100', '00000', '00100'],
  '?': ['01110', '10001', '00001', '00110', '00100', '00000', '00100'],
  '-': ['00000', '00000', '00000', '01110', '00000', '00000', '00000'],
  '(': ['00010', '00100', '01000', '01000', '01000', '00100', '00010'],
  ')': ['01000', '00100', '00010', '00010', '00010', '00100', '01000'],
  '/': ['00001', '00010', '00010', '00100', '01000', '01000', '10000'],
  '&': ['01100', '10010', '10100', '01000', '10101', '10010', '01101'],
  '%': ['11001', '11010', '00010', '00100', '01000', '01011', '10011'],
  "'": ['00100', '00100', '01000', '00000', '00000', '00000', '00000'],
  '"': ['01010', '01010', '00000', '00000', '00000', '00000', '00000'],
  '+': ['00000', '00100', '00100', '11111', '00100', '00100', '00000'],
  '=': ['00000', '00000', '11111', '00000', '11111', '00000', '00000'],
  '*': ['00000', '10101', '01110', '11111', '01110', '10101', '00000'],
  $: ['00100', '01111', '10100', '01110', '00101', '11110', '00100'],
  '#': ['01010', '01010', '11111', '01010', '11111', '01010', '01010'],
  '@': ['01110', '10001', '10111', '10101', '10110', '10000', '01110'],
  _: ['00000', '00000', '00000', '00000', '00000', '00000', '11111'],
  '[': ['01110', '01000', '01000', '01000', '01000', '01000', '01110'],
  ']': ['01110', '00010', '00010', '00010', '00010', '00010', '01110'],
  '<': ['00010', '00100', '01000', '10000', '01000', '00100', '00010'],
  '>': ['01000', '00100', '00010', '00001', '00010', '00100', '01000'],
};

// Normalise a character to one the font holds.
function glyphFor(ch: string): string[] {
  const c = ch.toUpperCase();
  if (FONT[c]) return FONT[c];
  if (c === '\u2019' || c === '\u2018') return FONT["'"]!;
  if (c === '\u2013' || c === '\u2014') return FONT['-']!;
  if (c === '\u201C' || c === '\u201D') return FONT['"']!;
  if (c === '\u2022') return ['00000', '00000', '01110', '01110', '01110', '00000', '00000'];
  return FONT[' ']!;
}

// ---- rasterizer ----
const px = new Uint8Array(W * H * 3);
function fill(c: RGB): void {
  for (let i = 0; i < W * H; i++) {
    px[i * 3] = c[0];
    px[i * 3 + 1] = c[1];
    px[i * 3 + 2] = c[2];
  }
}
function setPixel(x: number, y: number, c: RGB): void {
  if (x < 0 || x >= W || y < 0 || y >= H) return;
  const i = (y * W + x) * 3;
  px[i] = c[0];
  px[i + 1] = c[1];
  px[i + 2] = c[2];
}
function rect(x: number, y: number, w: number, h: number, c: RGB): void {
  for (let yy = y; yy < y + h; yy++) {
    for (let xx = x; xx < x + w; xx++) setPixel(xx, yy, c);
  }
}
function hline(x: number, y: number, w: number, t: number, c: RGB): void {
  rect(x, y, w, t, c);
}
// Filled disc (used for stars' centres, dots, the NK flag emblem).
function disc(cx: number, cy: number, r: number, c: RGB): void {
  for (let yy = cy - r; yy <= cy + r; yy++) {
    for (let xx = cx - r; xx <= cx + r; xx++) {
      if ((xx - cx) * (xx - cx) + (yy - cy) * (yy - cy) <= r * r) setPixel(xx, yy, c);
    }
  }
}
// A small five-point star drawn as a filled diamond cross (legible at small size).
function star(cx: number, cy: number, r: number, c: RGB): void {
  for (let d = -r; d <= r; d++) {
    setPixel(cx + d, cy, c);
    setPixel(cx, cy + d, c);
    setPixel(cx + d, cy + d, c);
    setPixel(cx + d, cy - d, c);
  }
  disc(cx, cy, Math.max(1, Math.floor(r / 2)), c);
}

// ---- text ----
function textWidth(s: string, scale: number): number {
  return s.length * 6 * scale - scale; // 5 px glyph + 1 px gap, per char
}
function drawText(x: number, y: number, s: string, scale: number, c: RGB): void {
  let cx = x;
  for (const ch of s) {
    const g = glyphFor(ch);
    for (let row = 0; row < 7; row++) {
      for (let col = 0; col < 5; col++) {
        if (g[row]![col] === '1') rect(cx + col * scale, y + row * scale, scale, scale, c);
      }
    }
    cx += 6 * scale;
  }
}
function drawTextCentred(cx: number, y: number, s: string, scale: number, c: RGB): void {
  drawText(cx - Math.floor(textWidth(s, scale) / 2), y, s, scale, c);
}
// Word-wrap a string to lines no wider than maxW (in px) at the given scale.
function wrap(s: string, scale: number, maxW: number): string[] {
  const words = s.split(' ');
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const next = cur ? cur + ' ' + w : w;
    if (textWidth(next, scale) <= maxW || !cur) cur = next;
    else {
      lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}
function drawPara(x: number, y: number, s: string, scale: number, maxW: number, c: RGB, lineGap = 4): number {
  const lines = wrap(s, scale, maxW);
  for (let i = 0; i < lines.length; i++) {
    drawText(x, y + i * (7 * scale + lineGap), lines[i]!, scale, c);
  }
  return y + lines.length * (7 * scale + lineGap);
}

// ---- PNG encoder (truecolour, filter 0, zlib level 9) ----
const CRC_TABLE: Uint32Array = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(buf: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]!) & 0xff]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + data.length);
  const dv = new DataView(out.buffer);
  dv.setUint32(0, data.length);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  out.set(data, 8);
  dv.setUint32(8 + data.length, crc32(out.subarray(4, 8 + data.length)));
  return out;
}
function encodePNG(): Buffer {
  const raw = new Uint8Array(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0; // filter: none
    raw.set(px.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
  }
  const idat = deflateSync(raw, { level: 9 });
  const ihdr = new Uint8Array(13);
  const dv = new DataView(ihdr.buffer);
  dv.setUint32(0, W);
  dv.setUint32(4, H);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type: truecolour
  const sig = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  return Buffer.concat([Buffer.from(sig), Buffer.from(chunk('IHDR', ihdr)), Buffer.from(chunk('IDAT', idat)), Buffer.from(chunk('IEND', new Uint8Array(0)))]);
}

// ---- layout ----
const M = 36; // margin
const CW = W - 2 * M; // content width: 952

function rule(y: number, t: number, c: RGB = INK): void {
  hline(M, y, CW, t, c);
}

function drawMasthead(): void {
  rect(0, 0, W, 8, RED);
  drawTextCentred(W / 2, 30, 'THE WORLD IN ONE PAGE', 7, INK);
  // Date line with rules either side.
  const date = 'THURSDAY, 3 DECEMBER 2026';
  const dw = textWidth(date, 3);
  const y = 108;
  hline(M, y + 10, Math.floor((CW - dw) / 2) - 24, 2, INK);
  hline(W - M - Math.floor((CW - dw) / 2) + 24, y + 10, Math.floor((CW - dw) / 2) - 24, 2, INK);
  drawTextCentred(W / 2, y, date, 3, RED);
  drawTextCentred(W / 2, 140, 'ONE DAY  •  ONE IMAGE  •  THE WORLD\u2019S NEWS', 2, GREY);
  rule(166, 3);
  rule(172, 1);
}

function drawFlagChina(x: number, y: number, w: number, h: number): void {
  rect(x, y, w, h, RED);
  star(x + 14, y + 13, 8, GOLD);
  star(x + 34, y + 8, 4, GOLD);
  star(x + 42, y + 16, 4, GOLD);
  star(x + 42, y + 26, 4, GOLD);
  star(x + 34, y + 34, 4, GOLD);
  // Pole.
  rect(x - 4, y - 6, 3, h + 12, INK);
  disc(x - 3, y - 8, 3, GOLD);
}
function drawFlagNK(x: number, y: number, w: number, h: number): void {
  const stripe = Math.floor(h / 6);
  rect(x, y, w, stripe, BLUE);
  rect(x, y + stripe, w, Math.floor(h / 6), WHITE);
  rect(x, y + 2 * stripe, w, h - 4 * stripe, RED);
  rect(x, y + h - 2 * stripe, w, Math.floor(h / 6), WHITE);
  rect(x, y + h - stripe, w, stripe, BLUE);
  disc(x + Math.floor(w / 2) - 14, y + Math.floor(h / 2), 15, WHITE);
  star(x + Math.floor(w / 2) - 14, y + Math.floor(h / 2), 9, RED);
  rect(x - 4, y - 6, 3, h + 12, INK);
  disc(x - 3, y - 8, 3, GOLD);
}

function drawLead(): void {
  const y0 = 190;
  drawText(M, y0, 'LEAD STORY  •  BEIJING', 2, RED);
  // Headline, left column.
  const hx = M;
  const hw = 600;
  let y = y0 + 26;
  y = drawPara(hx, y, 'KIM HEADS HOME AFTER FIRST STATE VISIT TO CHINA', 4, hw, INK, 6);
  y += 10;
  y = drawPara(
    hx,
    y,
    'North Korea\u2019s Kim Jong Un boarded his train home after a two-day state visit \u2014 the first by a North Korean leader in decades \u2014 pledging closer ties with Xi Jinping.',
    2,
    hw,
    INK,
    5,
  );
  y += 8;
  drawText(hx, y, 'XI OFFERED "UNWAVERING SUPPORT" AT THE BANQUET.', 2, GREY);
  // Flags, right column.
  const fx = 700;
  const fy = y0 + 30;
  rect(fx - 16, fy - 16, 288, 190, LIGHT);
  drawFlagChina(fx + 8, fy + 8, 110, 72);
  drawFlagNK(fx + 152, fy + 8, 110, 72);
  drawText(fx + 8, fy + 92, 'CHINA', 2, INK);
  drawText(fx + 152, fy + 92, 'NORTH KOREA', 2, INK);
  drawPara(fx + 8, fy + 118, 'RED CARPET, 21-GUN SALUTE, THEN HOME BY ARMOURED TRAIN.', 2, 256, GREY, 4);
  rule(424, 3);
  rule(430, 1);
}

function drawCell(x: number, y: number, w: number, kicker: string, headline: string, body: string): void {
  rect(x, y, w, 4, RED);
  drawText(x, y + 14, kicker, 2, RED);
  let yy = drawPara(x, y + 40, headline, 3, w, INK, 4);
  yy += 6;
  drawPara(x, yy, body, 2, w, INK, 5);
}

function drawGrid(): void {
  const y0 = 452;
  const colW = Math.floor((CW - 24) / 2); // 464
  const rowH = 168;
  drawCell(M, y0, colW, 'HONG KONG', 'FIRE TOLL HITS 159', 'Hong Kong\u2019s worst blaze in decades swept Wang Fuk Court in Tai Po; police say the toll may still rise.');
  drawCell(M + colW + 24, y0, colW, 'WASHINGTON', 'SENATE SENDS EPSTEIN FILES BILL TO TRUMP', 'Unanimous vote lets victims, states and lawmakers sue for records the Justice Dept. still withholds.');
  drawCell(M, y0 + rowH + 8, colW, 'WASHINGTON / DAMASCUS', 'TRUMP CLEARS U.S. MILITARY AID TO SYRIA', 'Washington takes its latest step toward normalising ties with Damascus.');
  drawCell(M + colW + 24, y0 + rowH + 8, colW, 'MIDDLE EAST', 'LEBANON, ISRAEL HOLD FIRST DIRECT TALKS IN DECADES', 'A rare direct meeting between the two neighbours, officials report.');
}

function drawBrief(): void {
  const y0 = 816;
  rule(y0, 3);
  drawText(M, y0 + 12, 'ALSO IN BRIEF', 2, RED);
  const items = [
    'U.S. HALTS IMMIGRATION APPLICATIONS FOR 19 NATIONS',
    'UKRAINE SEEKS AIR DEFENCES AS 60 PATRIOTS AWAIT U.S. APPROVAL',
    'U.S. SUPREME COURT SPLIT OVER ASSAULT-WEAPONS BANS',
    'OPENAI AND SPACEX AGREE TO BRING OPENAI MODELS TO GROK BUILD',
    'DOLLAR HITS 21-MONTH HIGH AS TRADERS BET ON U.S. RATE HIKES',
  ];
  let y = y0 + 38;
  for (const item of items) {
    rect(M, y + 2, 10, 10, RED);
    drawText(M + 20, y, item, 2, INK);
    y += 26;
  }
}

function drawFooter(): void {
  rule(976, 1);
  drawTextCentred(W / 2, 988, 'SOURCES: REUTERS  •  AP  •  CNN  •  WSJ  •  AL JAZEERA  •  THE STRAITS TIMES', 1, GREY);
}

// ---- main ----
function main(): void {
  fill(PAPER);
  rect(18, 18, W - 36, H - 36, INK); // outer frame, drawn as a border below
  rect(20, 20, W - 40, H - 40, PAPER);
  drawMasthead();
  drawLead();
  drawGrid();
  drawBrief();
  drawFooter();
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
  mkdirSync(outDir, { recursive: true });
  const outPath = join(outDir, 'entry.png');
  const png = encodePNG();
  writeFileSync(outPath, png);
  chmodSync(outPath, 0o644);
  console.error(`wrote ${outPath} (${png.length} bytes, ${W}x${H})`);
}

main();
