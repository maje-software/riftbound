// EXPERIMENT (debug.glsprites): pictures drawn as batched quads on the graphics card (WebGL) instead of one drawImage each.
// `recorder` stands in for the 2D context while a painter runs (paintOn() in render/canvas.js): it follows the same
// transforms and records every drawImage as a quad; small pictures share sheets, so that many quads are one draw.
// flushSprites() draws them and copies the result onto the screen. What a painter does besides (paths, strokes,
// gradients: a firefly over a bush) is kept as a list of 2D commands and carried out by replayLater(), over the pictures.
import { glCanvas } from './canvas.js';

const VERTEX = `attribute vec2 at; attribute vec2 uv; attribute vec4 tint; uniform vec2 size; varying vec2 t; varying vec4 c;
void main() { t = uv; c = tint; gl_Position = vec4(at.x * 2.0 / size.x - 1.0, 1.0 - at.y * 2.0 / size.y, 0.0, 1.0); }`;
const FRAGMENT = `precision mediump float; uniform sampler2D picture; varying vec2 t; varying vec4 c;
void main() { gl_FragColor = texture2D(picture, t) * c; }`;
const FLOATS = 32, // per quad: four corners of x, y, u, v, r, g, b, a
  MOST = 16000, // quads in one flush
  SHEET = 2048, // a shared sheet of small pictures
  SMALL = 640, // pictures up to this size go on a sheet
  SHEETS = 12;

let surface = null,
  gl = null,
  size = null,
  white = null,
  broken = false,
  quads = new Float32Array(FLOATS * 512),
  count = 0,
  real = null; // the 2D context the recorder stands in for
const batches = []; // { texture, lighter, first, count }
const textures = new WeakMap(); // picture -> { texture, u, v, us, vs, w, h } (us, vs: its share of the texture)
const sheets = []; // { texture, x, y, row }: where the next picture goes
const later = []; // 2D commands to carry out after the pictures: [name, args] or [name, value, true]
// What the last frame did, for measuring: quads drawn, draw calls, copies onto the screen, painters with 2D work.
export const spriteStats = { quads: 0, calls: 0, flushes: 0, mixed: 0, live: 0 };
let box = [0, 0, 0, 0]; // the screen rectangle the recorded quads cover

function start() {
  surface = glCanvas(1, 1);
  gl = surface.getContext('webgl', { alpha: true, antialias: false, depth: false, stencil: false });
  if (!gl) return false;
  surface.addEventListener('webglcontextlost', () => (broken = true));
  const program = gl.createProgram();
  for (const [kind, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ]) {
    const shader = gl.createShader(kind);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  ['at', 'uv', 'tint'].forEach((name, i) => gl.bindAttribLocation(program, i, name));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return false;
  gl.useProgram(program);
  size = gl.getUniformLocation(program, 'size');
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  const order = new Uint16Array(MOST * 6);
  for (let i = 0; i < MOST; i++) order.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3], i * 6);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, order, gl.STATIC_DRAW);
  for (let i = 0; i < 3; i++) gl.enableVertexAttribArray(i);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 32, 0);
  gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 32, 8);
  gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 32, 16);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.enable(gl.BLEND);
  // A white corner of the first sheet colours the filled boxes.
  const sheet = newSheet();
  gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 2, 2, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(16).fill(255));
  sheet.x = 4;
  sheet.row = 4;
  white = { texture: sheet.texture, u: 0.5 / SHEET, v: 0.5 / SHEET, us: 1 / SHEET, vs: 1 / SHEET, w: 1, h: 1 };
  return true;
}
function newTexture() {
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return texture;
}
function newSheet() {
  const sheet = { texture: newTexture(), x: 0, y: 0, row: 0 };
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, SHEET, SHEET, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  sheets.push(sheet);
  return sheet;
}
function textureOf(picture) {
  let entry = textures.get(picture);
  if (entry) {
    if (!entry.pool) return entry;
    // A canvas that is painted again while playing: a fresh copy for every use within a frame.
    let copy = entry.pool[entry.used++];
    if (!copy) entry.pool.push((copy = { texture: newTexture(), u: 0, v: 0, us: 1, vs: 1, w: 0, h: 0 }));
    copy.w = picture.width;
    copy.h = picture.height;
    gl.bindTexture(gl.TEXTURE_2D, copy.texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture);
    spriteStats.live++;
    return copy;
  }
  const w = picture.naturalWidth || picture.width,
    h = picture.naturalHeight || picture.height;
  if (!w || !h) throw new Error('an empty picture');
  if (picture.live) {
    textures.set(picture, (entry = { pool: [], used: 0 }));
    lives.push(entry);
    return textureOf(picture);
  }
  if (w <= SMALL && h <= SMALL) {
    // A place on a shared sheet, in rows, with a clear margin around it.
    let sheet = sheets[sheets.length - 1];
    if (sheet.x + w + 2 > SHEET) {
      sheet.x = 0;
      sheet.y += sheet.row + 2;
      sheet.row = 0;
    }
    if (sheet.y + h + 2 > SHEET) sheet = sheets.length < SHEETS ? newSheet() : null;
    if (sheet) {
      gl.bindTexture(gl.TEXTURE_2D, sheet.texture);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, sheet.x, sheet.y, gl.RGBA, gl.UNSIGNED_BYTE, picture);
      entry = { texture: sheet.texture, u: sheet.x / SHEET, v: sheet.y / SHEET, us: w / SHEET, vs: h / SHEET, w, h };
      sheet.x += w + 2;
      sheet.row = Math.max(sheet.row, h);
      textures.set(picture, entry);
      return entry;
    }
  }
  entry = { texture: newTexture(), u: 0, v: 0, us: 1, vs: 1, w, h };
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture);
  textures.set(picture, entry);
  return entry;
}
const lives = [];
const HEX = /^#([0-9a-f]{6})([0-9a-f]{2})?$/i;

// The stand-in for the 2D context: transforms, opacity, drawImage and small filled boxes become quads. Everything else
// of the 2D context exists too (the methods and properties are added below the class) and switches to `later`.
class Recorder {
  constructor() {
    this.m = [1, 0, 0, 1, 0, 0];
    this.stack = [];
    this.alpha = 1;
    this.paint = '#000';
    this.blend = 'source-over';
    this.props = {}; // every other property set by the painters, for when 2D work begins
    this.deferring = false;
    this.depth = 0; // saves since the 2D work began
  }
  get canvas() {
    return real.canvas;
  }
  get globalAlpha() {
    return this.alpha;
  }
  set globalAlpha(v) {
    this.alpha = v;
    if (this.deferring) later.push(['globalAlpha', v, true]);
  }
  get fillStyle() {
    return this.paint;
  }
  set fillStyle(v) {
    this.paint = v;
    if (this.deferring) later.push(['fillStyle', v, true]);
  }
  get globalCompositeOperation() {
    return this.blend;
  }
  set globalCompositeOperation(v) {
    this.blend = v;
    if (v !== 'source-over' && v !== 'lighter') this.defer();
    if (this.deferring) later.push(['globalCompositeOperation', v, true]);
  }
  // From here to the end of this painter everything is 2D work for later, begun in the state the painter has reached.
  defer() {
    if (this.deferring) return;
    this.deferring = true;
    this.depth = 0;
    spriteStats.mixed++;
    later.push(['save', []], ['setTransform', this.m.slice()]);
    later.push(
      ['globalAlpha', this.alpha, true],
      ['fillStyle', this.paint, true],
      ['globalCompositeOperation', this.blend, true],
    );
    for (const k in this.props) later.push([k, this.props[k], true]);
  }
  // Called when a painter is done.
  settle() {
    if (!this.deferring) return;
    for (let i = this.depth; i >= 0; i--) later.push(['restore', []]);
    this.deferring = false;
  }
  save() {
    const m = this.m;
    this.stack.push(m[0], m[1], m[2], m[3], m[4], m[5], this.alpha, this.paint, this.blend, this.props);
    this.props = Object.create(this.props);
    if (this.deferring) (this.depth++, later.push(['save', []]));
  }
  restore() {
    const s = this.stack;
    if (s.length < 10) return;
    this.props = s.pop();
    this.blend = s.pop();
    this.paint = s.pop();
    this.alpha = s.pop();
    const m = this.m;
    for (let i = 5; i >= 0; i--) m[i] = s.pop();
    if (this.deferring && this.depth > 0) (this.depth--, later.push(['restore', []]));
  }
  transform(a, b, c, d, e, f) {
    const m = this.m,
      [p, q, r, s] = m;
    m[0] = p * a + r * b;
    m[1] = q * a + s * b;
    m[2] = p * c + r * d;
    m[3] = q * c + s * d;
    m[4] += p * e + r * f;
    m[5] += q * e + s * f;
    if (this.deferring) later.push(['transform', [a, b, c, d, e, f]]);
  }
  setTransform(a, b, c, d, e, f) {
    if (typeof a === 'object') ({ a, b, c, d, e, f } = a);
    this.m = [a, b, c, d, e, f];
    if (this.deferring) later.push(['setTransform', [a, b, c, d, e, f]]);
  }
  getTransform() {
    return new DOMMatrix(this.m);
  }
  translate(x, y) {
    const m = this.m;
    m[4] += m[0] * x + m[2] * y;
    m[5] += m[1] * x + m[3] * y;
    if (this.deferring) later.push(['translate', [x, y]]);
  }
  scale(x, y) {
    const m = this.m;
    m[0] *= x;
    m[1] *= x;
    m[2] *= y;
    m[3] *= y;
    if (this.deferring) later.push(['scale', [x, y]]);
  }
  rotate(angle) {
    const c = Math.cos(angle),
      s = Math.sin(angle),
      was = this.deferring;
    this.deferring = false;
    this.transform(c, s, -s, c, 0, 0);
    this.deferring = was;
    if (was) later.push(['rotate', [angle]]);
  }
  drawImage(picture, ...at) {
    if (this.deferring) return void later.push(['drawImage', [picture, ...at]]);
    const entry = textureOf(picture),
      [a, b, c, d, e, f, g, h] = at;
    if (e === undefined) this.quad(entry, 0, 0, 1, 1, a, b, c ?? entry.w, d ?? entry.h, 1, 1, 1, 1);
    else this.quad(entry, a / entry.w, b / entry.h, (a + c) / entry.w, (b + d) / entry.h, e, f, g, h, 1, 1, 1, 1);
  }
  fillRect(x, y, w, h) {
    const hex = !this.deferring && HEX.exec(this.paint);
    if (!hex) return (this.defer(), void later.push(['fillRect', [x, y, w, h]]));
    const n = parseInt(hex[1], 16),
      a = hex[2] ? parseInt(hex[2], 16) / 255 : 1;
    this.quad(white, 0, 0, 0, 0, x, y, w, h, ((n >> 16) / 255) * a, (((n >> 8) & 255) / 255) * a, ((n & 255) / 255) * a, a);
  }
  // One picture: its corners through the transform, with its opacity (colours are premultiplied).
  quad(entry, u0, v0, u1, v1, x, y, w, h, r, g, b, alpha) {
    if (count >= MOST) throw new Error('too many pictures');
    if ((count + 1) * FLOATS > quads.length) {
      const larger = new Float32Array(quads.length * 2);
      larger.set(quads);
      quads = larger;
    }
    const m = this.m,
      k = this.alpha,
      last = batches[batches.length - 1],
      lighter = this.blend === 'lighter';
    if (last && last.texture === entry.texture && last.lighter === lighter) last.count++;
    else batches.push({ texture: entry.texture, lighter, first: count, count: 1 });
    u0 = entry.u + u0 * entry.us;
    u1 = entry.u + u1 * entry.us;
    v0 = entry.v + v0 * entry.vs;
    v1 = entry.v + v1 * entry.vs;
    let n = count++ * FLOATS;
    for (let i = 0; i < 4; i++) {
      const px = x + (i & 1 ? w : 0),
        py = y + (i & 2 ? h : 0),
        sx = m[0] * px + m[2] * py + m[4],
        sy = m[1] * px + m[3] * py + m[5];
      if (sx < box[0]) box[0] = sx;
      if (sy < box[1]) box[1] = sy;
      if (sx > box[2]) box[2] = sx;
      if (sy > box[3]) box[3] = sy;
      quads[n++] = sx;
      quads[n++] = sy;
      quads[n++] = i & 1 ? u1 : u0;
      quads[n++] = i & 2 ? v1 : v0;
      quads[n++] = r * k;
      quads[n++] = g * k;
      quads[n++] = b * k;
      quads[n++] = alpha * k;
    }
  }
}
// The rest of the 2D context: methods become 2D work for later, properties are remembered for when it begins.
const ASK = new Set(['createLinearGradient', 'createRadialGradient', 'createConicGradient', 'createPattern', 'measureText']);
function complete() {
  const proto = CanvasRenderingContext2D.prototype;
  for (const name of Object.getOwnPropertyNames(proto)) {
    if (name === 'constructor' || Object.getOwnPropertyDescriptor(Recorder.prototype, name)) continue;
    const d = Object.getOwnPropertyDescriptor(proto, name);
    if (typeof d.value === 'function')
      Recorder.prototype[name] = ASK.has(name)
        ? function (...args) {
            return real[name](...args);
          }
        : function (...args) {
            this.defer();
            later.push([name, args]);
          };
    else if (d.set)
      Object.defineProperty(Recorder.prototype, name, {
        get() {
          return name in this.props ? this.props[name] : real[name];
        },
        set(v) {
          this.props[name] = v;
          // A picture drawn under a shadow or a filter is 2D work too.
          if ((name === 'filter' && v !== 'none') || (name === 'shadowBlur' && v)) this.defer();
          if (this.deferring) later.push([name, v, true]);
        },
      });
  }
}
export const recorder = new Recorder();

// Call before recording a run: the recorder takes over where the 2D context `g` stands. False: WebGL is not to be had.
export function beginSprites(g) {
  if (broken) return false;
  if (!gl) {
    if (!start()) return !(broken = true);
    complete();
  }
  real = g;
  const t = g.getTransform();
  recorder.m = [t.a, t.b, t.c, t.d, t.e, t.f];
  recorder.stack.length = 0;
  recorder.alpha = g.globalAlpha;
  recorder.blend = 'source-over';
  recorder.props = {};
  recorder.deferring = false;
  count = batches.length = later.length = 0;
  for (const entry of lives) entry.used = 0;
  box = [Infinity, Infinity, -Infinity, -Infinity];
  spriteStats.quads = spriteStats.calls = spriteStats.flushes = spriteStats.mixed = spriteStats.live = 0;
  return true;
}
// Draws what was recorded and copies it onto `g`, over what is there. The recording starts empty again, in the same place.
export function flushSprites(g) {
  if (!count) return;
  const width = g.canvas.width,
    height = g.canvas.height;
  if (surface.width !== width || surface.height !== height) {
    surface.width = width;
    surface.height = height;
  }
  const x0 = Math.max(0, Math.floor(box[0]) - 1),
    y0 = Math.max(0, Math.floor(box[1]) - 1),
    x1 = Math.min(width, Math.ceil(box[2]) + 1),
    y1 = Math.min(height, Math.ceil(box[3]) + 1);
  if (x1 > x0 && y1 > y0) {
    gl.viewport(0, 0, width, height);
    gl.uniform2f(size, width, height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.bufferData(gl.ARRAY_BUFFER, quads.subarray(0, count * FLOATS), gl.DYNAMIC_DRAW);
    for (const batch of batches) {
      gl.bindTexture(gl.TEXTURE_2D, batch.texture);
      gl.blendFunc(gl.ONE, batch.lighter ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA);
      gl.drawElements(gl.TRIANGLES, batch.count * 6, gl.UNSIGNED_SHORT, batch.first * 12);
    }
    g.save();
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
    g.drawImage(surface, x0, y0, x1 - x0, y1 - y0, x0, y0, x1 - x0, y1 - y0);
    g.restore();
    spriteStats.flushes++;
    spriteStats.calls += batches.length;
    spriteStats.quads += count;
  }
  count = batches.length = 0;
  box = [Infinity, Infinity, -Infinity, -Infinity];
}
// The 2D work the painters left, over the pictures drawn so far.
export function replayLater(g) {
  for (const [name, value, property] of later) {
    if (property) g[name] = value;
    else g[name](...value);
  }
  later.length = 0;
}
