// public/workers/scatter.worker.js
// Plain JS worker so Next.js doesn't need special bundling.
// Responsible for WebGL2 rendering of interleaved float data frames from main thread.

let gl = null;
let offscreen = null;
let program = null;
let buf = null;
let vao = null;
let u_resolution = null;
let dataView = null; // Float32Array
let floatsPerPoint = 6; // x,y,size,r,g,b
let running = false;

function compile(gl, type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    const info = gl.getShaderInfoLog(s);
    throw new Error(info);
  }
  return s;
}

const vertexSrc = `#version 300 es
precision highp float;
in vec2 a_pos;
in float a_size;
in vec3 a_color;
uniform vec2 u_resolution;
out vec3 v_color;
void main() {
  vec2 zeroToOne = a_pos / u_resolution;
  vec2 clip = zeroToOne * 2.0 - 1.0;
  gl_Position = vec4(clip * vec2(1, -1), 0, 1);
  gl_PointSize = a_size;
  v_color = a_color;
}
`;

const fragSrc = `#version 300 es
precision highp float;
in vec3 v_color;
out vec4 outColor;
void main() {
  // simple circular point
  vec2 coord = gl_PointCoord - 0.5;
  float r = dot(coord, coord);
  if (r > 0.25) discard;
  outColor = vec4(v_color, 1.0);
}
`;

function initGL(cnv) {
  offscreen = cnv;
  gl = offscreen.getContext("webgl2", { antialias: false });
  if (!gl) {
    postMessage({ type: "error", message: "WebGL2 not supported" });
    return;
  }

  const vs = compile(gl, gl.VERTEX_SHADER, vertexSrc);
  const fs = compile(gl, gl.FRAGMENT_SHADER, fragSrc);
  program = gl.createProgram();
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(program));
  }

  vao = gl.createVertexArray();
  gl.bindVertexArray(vao);

  buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);

  const stride = floatsPerPoint * 4;
  const a_pos = gl.getAttribLocation(program, "a_pos");
  gl.enableVertexAttribArray(a_pos);
  gl.vertexAttribPointer(a_pos, 2, gl.FLOAT, false, stride, 0);

  const a_size = gl.getAttribLocation(program, "a_size");
  gl.enableVertexAttribArray(a_size);
  gl.vertexAttribPointer(a_size, 1, gl.FLOAT, false, stride, 8);

  const a_color = gl.getAttribLocation(program, "a_color");
  gl.enableVertexAttribArray(a_color);
  gl.vertexAttribPointer(a_color, 3, gl.FLOAT, false, stride, 12);

  u_resolution = gl.getUniformLocation(program, "u_resolution");

  gl.useProgram(program);

  // initial GL state
  gl.disable(gl.DEPTH_TEST);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
}

function renderLoop() {
  if (!gl) return;
  running = true;
  function frame() {
    if (!running) return;
    gl.viewport(0, 0, offscreen.width, offscreen.height);
    gl.clearColor(1, 1, 1, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);

    if (dataView) {
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      // upload buffer
      gl.bufferData(gl.ARRAY_BUFFER, dataView, gl.DYNAMIC_DRAW);

      gl.uniform2f(u_resolution, offscreen.width, offscreen.height);
      gl.bindVertexArray(vao);
      const count = dataView.byteLength / (floatsPerPoint * 4);
      gl.drawArrays(gl.POINTS, 0, count);
    }

    self.requestAnimationFrame(frame);
  }
  self.requestAnimationFrame(frame);
}

onmessage = (evt) => {
  const msg = evt.data;
  if (msg.type === "init") {
    // msg.canvas is OffscreenCanvas (transferred)
    try {
      initGL(msg.canvas);
      // set size if provided
      if (msg.width) {
        msg.canvas.width = msg.width;
        msg.canvas.height = msg.height;
      }
      postMessage({ type: "ready" });
      renderLoop();
    } catch (e) {
      postMessage({ type: "error", message: e.message });
    }
    return;
  }

  if (msg.type === "frame") {
    // Received an ArrayBuffer with float data
    // We'll wrap it into a Float32Array. The main thread may transfer the buffer; if it does, it's neutered there.
    try {
      // Accept either ArrayBuffer or SharedArrayBuffer
      dataView = new Float32Array(msg.buffer);
    } catch (e) {
      postMessage({ type: "error", message: e.message });
    }
    return;
  }

  if (msg.type === "resize") {
    if (offscreen) {
      offscreen.width = msg.width;
      offscreen.height = msg.height;
    }
    return;
  }

  if (msg.type === "terminate") {
    running = false;
    close();
  }
};
