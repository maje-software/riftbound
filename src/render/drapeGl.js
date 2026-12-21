// The ground sheet bent over the hills as one textured mesh on the graphics card (WebGL): an experiment behind debug.gldrape.
// render/hills.js bends it with hundreds of image copies a frame otherwise, and does so whenever this returns false.
import { glCanvas } from './canvas.js';

const VERTEX = `attribute vec2 at; attribute vec2 uv; uniform vec2 size; varying vec2 t;
void main() { t = uv; gl_Position = vec4(at.x * 2.0 / size.x - 1.0, 1.0 - at.y * 2.0 / size.y, 0.0, 1.0); }`;
const FRAGMENT = `precision mediump float; uniform sampler2D sheet; varying vec2 t;
void main() { gl_FragColor = vec4(texture2D(sheet, t).rgb, 1.0); }`;

let surface = null, // the WebGL canvas, as large as the screen's
  gl = null,
  size = null,
  broken = false,
  corners = new Float32Array(0), // per lattice point: x, y on the screen (lifted), u, v on the sheet
  order = new Uint16Array(0),
  made = ''; // the lattice the index list was made for: 'cols,rows'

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
  gl.bindAttribLocation(program, 0, 'at');
  gl.bindAttribLocation(program, 1, 'uv');
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return false;
  gl.useProgram(program);
  size = gl.getUniformLocation(program, 'size');
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.enableVertexAttribArray(0);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 16, 0);
  gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 16, 8);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return true;
}

// Draws `sheet` (the flat ground, canvas.width wide) onto g, each point of a lattice of `cell` map units lifted by its
// height. camX, camY: the map point at the sheet's top left; scale: pixels per map unit. False: nothing was drawn.
export function drapeGl(g, sheet, width, height, camX, camY, scale, cell, landZ) {
  if (broken) return false;
  if (!gl && !start()) return !(broken = true);
  if (surface.width !== width || surface.height !== height) {
    surface.width = width;
    surface.height = height;
  }
  const col = Math.floor(camX / cell),
    north = Math.floor(camY / cell) * cell,
    cols = Math.ceil((width - (col * cell - camX) * scale) / (cell * scale)) + 1,
    rows = Math.ceil((sheet.height / scale + camY - north) / cell) + 1;
  if (cols * rows > 65000) return false;
  if (corners.length < cols * rows * 4) corners = new Float32Array(cols * rows * 4);
  let n = 0;
  for (let j = 0; j < rows; j++) {
    const y = north + j * cell,
      flat = (y - camY) * scale;
    for (let k = 0; k < cols; k++) {
      const x = (col + k) * cell,
        px = (x - camX) * scale;
      corners[n++] = px;
      corners[n++] = flat - landZ(x, y) * scale;
      corners[n++] = px / width;
      corners[n++] = flat / sheet.height;
    }
  }
  if (made !== cols + ',' + rows) {
    // Row by row from the north, so that nearer ground lies over farther ground where a slope folds over.
    made = cols + ',' + rows;
    order = new Uint16Array((cols - 1) * (rows - 1) * 6);
    let i = 0;
    for (let j = 0; j < rows - 1; j++)
      for (let k = 0; k < cols - 1; k++) {
        const a = j * cols + k,
          b = a + cols;
        order.set([a, a + 1, b, a + 1, b + 1, b], i);
        i += 6;
      }
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, order, gl.STATIC_DRAW);
  }
  gl.viewport(0, 0, width, height);
  gl.uniform2f(size, width, height);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sheet);
  gl.bufferData(gl.ARRAY_BUFFER, corners.subarray(0, n), gl.DYNAMIC_DRAW);
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);
  gl.drawElements(gl.TRIANGLES, order.length, gl.UNSIGNED_SHORT, 0);
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.drawImage(surface, 0, 0);
  return true;
}
