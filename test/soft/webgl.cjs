// WebGL2 поверх OpenGL ES 3.2 (Mesa, программный расчёт)
const g = require('./gl.node');
const K = {};
`DEPTH_BUFFER_BIT 256 STENCIL_BUFFER_BIT 1024 COLOR_BUFFER_BIT 16384 POINTS 0 LINES 1 LINE_LOOP 2 LINE_STRIP 3 TRIANGLES 4 TRIANGLE_STRIP 5 TRIANGLE_FAN 6 ZERO 0 ONE 1 SRC_COLOR 768 ONE_MINUS_SRC_COLOR 769 SRC_ALPHA 770 ONE_MINUS_SRC_ALPHA 771 DST_ALPHA 772 ONE_MINUS_DST_ALPHA 773 DST_COLOR 774 ONE_MINUS_DST_COLOR 775 SRC_ALPHA_SATURATE 776 CONSTANT_COLOR 32769 ONE_MINUS_CONSTANT_COLOR 32770 CONSTANT_ALPHA 32771 ONE_MINUS_CONSTANT_ALPHA 32772 FUNC_ADD 32774 FUNC_SUBTRACT 32778 FUNC_REVERSE_SUBTRACT 32779 MIN 32775 MAX 32776 ARRAY_BUFFER 34962 ELEMENT_ARRAY_BUFFER 34963 UNIFORM_BUFFER 35345 PIXEL_PACK_BUFFER 35051 PIXEL_UNPACK_BUFFER 35052 STREAM_DRAW 35040 STATIC_DRAW 35044 DYNAMIC_DRAW 35048 STREAM_READ 35041 CULL_FACE 2884 BLEND 3042 DITHER 3024 STENCIL_TEST 2960 DEPTH_TEST 2929 SCISSOR_TEST 3089 POLYGON_OFFSET_FILL 32823 SAMPLE_ALPHA_TO_COVERAGE 32926 NO_ERROR 0 CW 2304 CCW 2305 FRONT 1028 BACK 1029 FRONT_AND_BACK 1032 BYTE 5120 UNSIGNED_BYTE 5121 SHORT 5122 UNSIGNED_SHORT 5123 INT 5124 UNSIGNED_INT 5125 FLOAT 5126 HALF_FLOAT 5131 DEPTH_COMPONENT 6402 ALPHA 6406 RGB 6407 RGBA 6408 LUMINANCE 6409 LUMINANCE_ALPHA 6410 RED 6403 RG 33319 RED_INTEGER 36244 RG_INTEGER 33320 RGB_INTEGER 36248 RGBA_INTEGER 36249 UNSIGNED_SHORT_4_4_4_4 32819 UNSIGNED_SHORT_5_5_5_1 32820 UNSIGNED_SHORT_5_6_5 33635 UNSIGNED_INT_5_9_9_9_REV 35902 UNSIGNED_INT_2_10_10_10_REV 33640 UNSIGNED_INT_10F_11F_11F_REV 35899 UNSIGNED_INT_24_8 34042 FLOAT_32_UNSIGNED_INT_24_8_REV 36269 FRAGMENT_SHADER 35632 VERTEX_SHADER 35633 COMPILE_STATUS 35713 LINK_STATUS 35714 ACTIVE_ATTRIBUTES 35721 ACTIVE_UNIFORMS 35718 VENDOR 7936 RENDERER 7937 VERSION 7938 SHADING_LANGUAGE_VERSION 35724 NEVER 512 LESS 513 EQUAL 514 LEQUAL 515 GREATER 516 NOTEQUAL 517 GEQUAL 518 ALWAYS 519 KEEP 7680 REPLACE 7681 INCR 7682 DECR 7683 INVERT 5386 NEAREST 9728 LINEAR 9729 NEAREST_MIPMAP_NEAREST 9984 LINEAR_MIPMAP_NEAREST 9985 NEAREST_MIPMAP_LINEAR 9986 LINEAR_MIPMAP_LINEAR 9987 TEXTURE_MAG_FILTER 10240 TEXTURE_MIN_FILTER 10241 TEXTURE_WRAP_S 10242 TEXTURE_WRAP_T 10243 TEXTURE_WRAP_R 32882 TEXTURE_2D 3553 TEXTURE_3D 32879 TEXTURE_2D_ARRAY 35866 TEXTURE_CUBE_MAP 34067 TEXTURE_CUBE_MAP_POSITIVE_X 34069 TEXTURE0 33984 REPEAT 10497 CLAMP_TO_EDGE 33071 MIRRORED_REPEAT 33648 TEXTURE_COMPARE_MODE 34892 TEXTURE_COMPARE_FUNC 34893 COMPARE_REF_TO_TEXTURE 34894 TEXTURE_BASE_LEVEL 33084 TEXTURE_MAX_LEVEL 33085 LOW_FLOAT 36336 MEDIUM_FLOAT 36337 HIGH_FLOAT 36338 FRAMEBUFFER 36160 READ_FRAMEBUFFER 36008 DRAW_FRAMEBUFFER 36009 RENDERBUFFER 36161 RGBA4 32854 RGB5_A1 32855 RGBA8 32856 RGB8 32849 RGB565 36194 R8 33321 RG8 33323 SRGB8 35905 SRGB8_ALPHA8 35907 R16F 33325 RG16F 33327 RGBA16F 34842 RGB16F 34843 R32F 33326 RG32F 33328 RGBA32F 34836 RGB32F 34837 R11F_G11F_B10F 35898 RGB9_E5 35901 RGB10_A2 32857 DEPTH_COMPONENT16 33189 DEPTH_COMPONENT24 33190 DEPTH_COMPONENT32F 36012 DEPTH24_STENCIL8 35056 DEPTH32F_STENCIL8 36013 DEPTH_STENCIL 34041 COLOR_ATTACHMENT0 36064 DEPTH_ATTACHMENT 36096 STENCIL_ATTACHMENT 36128 DEPTH_STENCIL_ATTACHMENT 33306 FRAMEBUFFER_COMPLETE 36053 MAX_COMBINED_TEXTURE_IMAGE_UNITS 35661 MAX_TEXTURE_IMAGE_UNITS 34930 MAX_VERTEX_TEXTURE_IMAGE_UNITS 35660 MAX_TEXTURE_SIZE 3379 MAX_CUBE_MAP_TEXTURE_SIZE 34076 MAX_VERTEX_ATTRIBS 34921 MAX_VERTEX_UNIFORM_VECTORS 36347 MAX_VARYING_VECTORS 36348 MAX_FRAGMENT_UNIFORM_VECTORS 36349 MAX_SAMPLES 36183 MAX_UNIFORM_BUFFER_BINDINGS 35375 SAMPLES 32937 UNPACK_ALIGNMENT 3317 UNPACK_ROW_LENGTH 3314 UNPACK_SKIP_ROWS 3315 UNPACK_SKIP_PIXELS 3316 UNPACK_IMAGE_HEIGHT 32878 UNPACK_SKIP_IMAGES 32877 PACK_ALIGNMENT 3333 UNPACK_FLIP_Y_WEBGL 37440 UNPACK_PREMULTIPLY_ALPHA_WEBGL 37441 UNPACK_COLORSPACE_CONVERSION_WEBGL 37443 BROWSER_DEFAULT_WEBGL 37444 NONE 0 SYNC_GPU_COMMANDS_COMPLETE 37143 SYNC_FLUSH_COMMANDS_BIT 1 TIMEOUT_EXPIRED 37147 ALREADY_SIGNALED 37146 CONDITION_SATISFIED 37148 WAIT_FAILED 37149 IMPLEMENTATION_COLOR_READ_FORMAT 35739 IMPLEMENTATION_COLOR_READ_TYPE 35738 SCISSOR_BOX 3088 VIEWPORT 2978 INVALID_ENUM 1280 INVALID_VALUE 1281 INVALID_OPERATION 1282 ACTIVE_UNIFORM_BLOCKS 35382 TRANSFORM_FEEDBACK_BUFFER 35982 DEPTH_WRITEMASK 2930 INVALID_INDEX 4294967295 CONTEXT_LOST_WEBGL 37442 SCREEN_EXT 0 INTERLEAVED_ATTRIBS 35980 RASTERIZER_DISCARD 35977 DEPTH_FUNC 2932 COLOR 6144 DEPTH 6145 STENCIL 6146 SAMPLER_2D 35678 FLOAT_MAT2 35674 FLOAT_MAT3 35675 FLOAT_MAT4 35676`.split(/\s+/).forEach((v, i, a) => i % 2 && (K[a[i - 1]] = +v));
const h = (o) => (o ? o.h : 0), img = (o) => o && typeof o === 'object' && !ArrayBuffer.isView(o) && (o._c || o.getContext || o.data || o.src !== undefined);
class Obj { constructor(h) { this.h = h; } }
function pixels(src, flip, W, H) {
  if (src._c) src = src._c;
  if (src._i) src = src._i;
  let d, w = src.width, ht = src.height;
  if (src.data && !src.getContext && src.data.length >= w * ht * 4) d = src.data;
  else if (src.getContext) d = src.getContext('2d').getImageData(0, 0, w, ht).data;
  else { const { createCanvas } = require('/opt/node-tools/node_modules/@napi-rs/canvas'), c = createCanvas(w, ht), q = c.getContext('2d'); q.drawImage(src, 0, 0); d = q.getImageData(0, 0, w, ht).data; }
  d = new Uint8Array(d.buffer, d.byteOffset, w * ht * 4);
  if (flip) { const o = new Uint8Array(d.length), s = w * 4; for (let y = 0; y < ht; y++) o.set(d.subarray(y * s, y * s + s), (ht - 1 - y) * s); d = o; }
  return { d, w, h: ht };
}
const BPP = { 6408: 4, 6407: 3, 33319: 2, 6403: 1, 6402: 1, 36249: 4 };
function flipRows(a, w, ht, fmt) { const n = (BPP[fmt] || 4) * w; if (a.length < n * ht) return a; const o = new a.constructor(a.length); for (let y = 0; y < ht; y++) o.set(a.subarray(y * n, y * n + n), (ht - 1 - y) * n); return o; }
class GL {
  constructor(canvas) {
    Object.assign(this, K); this.canvas = canvas; this.flip = 0; this.cur = null; this.errs = []; this.stat = { calls: 0, tri: 0, buf: 0, tex: 0 }; this.fb0 = 0; this.resize();
  }
  get drawingBufferWidth() { return this.canvas.width; } get drawingBufferHeight() { return this.canvas.height; }
  resize() {
    const w = Math.max(1, this.canvas.width | 0), ht = Math.max(1, this.canvas.height | 0);
    if (this.w === w && this.hh === ht) return; this.w = w; this.hh = ht;
    if (!this.fb0) { this.fb0 = g.GenFramebuffer(); this.r0 = g.GenRenderbuffer(); this.r1 = g.GenRenderbuffer(); }
    g.BindRenderbuffer(36161, this.r0); g.RenderbufferStorage(36161, 32856, w, ht); g.BindRenderbuffer(36161, this.r1); g.RenderbufferStorage(36161, 35056, w, ht);
    g.BindFramebuffer(36160, this.fb0); g.FramebufferRenderbuffer(36160, 36064, 36161, this.r0); g.FramebufferRenderbuffer(36160, 33306, 36161, this.r1);
    g.Viewport(0, 0, w, ht); this.fresh = 1;
  }
  getContextAttributes() { return { alpha: false, depth: true, stencil: false, antialias: false, premultipliedAlpha: true, powerPreference: 'default' }; }
  isContextLost() { return false; }
  getSupportedExtensions() { return ['EXT_color_buffer_float', 'EXT_color_buffer_half_float', 'OES_texture_float_linear', 'EXT_texture_filter_anisotropic']; }
  getExtension(n) { return n === 'EXT_texture_filter_anisotropic' ? { TEXTURE_MAX_ANISOTROPY_EXT: 34046, MAX_TEXTURE_MAX_ANISOTROPY_EXT: 34047 } : this.getSupportedExtensions().includes(n) ? {} : null; }
  getParameter(p) {
    if (p === 7938) return 'WebGL 2.0 (soft)'; if (p === 35724) return 'WebGL GLSL ES 3.00'; if (p === 7936 || p === 7937) return g.GetString(p);
    if (p === 3088 || p === 2978) return new Int32Array([0, 0, this.w, this.hh]); if (p === 34047) return 4; if (p === 2849) return 1; if (p === 36183) return Math.min(4, g.GetInt(p));
    return g.GetInt(p);
  }
  getShaderPrecisionFormat() { return { precision: 23, rangeMin: 127, rangeMax: 127 }; }
  getProgramParameter(p, n) { const v = g.GetProgramiv(h(p), n); return n === 35714 ? !!v : v; }
  getShaderParameter(s, n) { const v = g.GetShaderiv(h(s), n); return n === 35713 ? !!v : v; }
  getProgramInfoLog(p) { return g.ProgramLog(h(p)); } getShaderInfoLog(s) { return g.ShaderLog(h(s)); }
  shaderSource(s, t) { s.t = t; g.ShaderSource(h(s), t); } getShaderSource(s) { return s.t; }
  getActiveUniform(p, i) { return g.ActiveUniform(h(p), i); } getActiveAttrib(p, i) { return g.ActiveAttrib(h(p), i); }
  getUniformLocation(p, n) { const l = g.GetUniformLocation(h(p), n); return l < 0 ? null : new Obj(l); } getAttribLocation(p, n) { return g.GetAttribLocation(h(p), n); }
  createProgram() { return new Obj(g.CreateProgram()); } createShader(t) { return new Obj(g.CreateShader(t)); }
  attachShader(p, s) { g.AttachShader(h(p), h(s)); } detachShader(p, s) { g.DetachShader(h(p), h(s)); } compileShader(s) { g.CompileShader(h(s)); if (!g.GetShaderiv(h(s), 35713)) console.error('ШЕЙДЕР', g.ShaderLog(h(s)).slice(0, 900)); } linkProgram(p) { g.LinkProgram(h(p)); if (!g.GetProgramiv(h(p), 35714)) console.error('ПРОГРАММА', g.ProgramLog(h(p)).slice(0, 900)); } useProgram(p) { g.UseProgram(h(p)); }
  deleteProgram(p) { p && g.DeleteProgram(h(p)); } deleteShader(p) { p && g.DeleteShader(h(p)); } bindAttribLocation(p, i, n) { g.BindAttribLocation(h(p), i, n); }
  bindFramebuffer(t, f) { this.cur = f; g.BindFramebuffer(t, f ? h(f) : this.fb0); }
  drawBuffers(a) { if (!this.cur) a = [36064]; g.DrawBuffers(a.length, Int32Array.from(a)); } readBuffer(b) { g.ReadBuffer(b === 1029 ? 36064 : b); }
  invalidateFramebuffer() {} framebufferRenderbuffer(a, b, c, r) { g.FramebufferRenderbuffer(a, b, c, h(r)); } framebufferTexture2D(a, b, c, t, l) { g.FramebufferTexture2D(a, b, c, h(t), l); } framebufferTextureLayer(a, b, t, l, y) { g.FramebufferTextureLayer(a, b, h(t), l, y); }
  bindBuffer(t, b) { g.BindBuffer(t, h(b)); } bindBufferBase(t, i, b) { g.BindBufferBase(t, i, h(b)); } bindTexture(t, b) { g.BindTexture(t, h(b)); } bindRenderbuffer(t, b) { g.BindRenderbuffer(t, h(b)); } bindVertexArray(b) { g.BindVertexArray(h(b)); }
  bufferData(t, d, u) { if (typeof d === 'number') g.BufferData(t, d, null, u); else { g.BufferData(t, d.byteLength, d, u); this.stat.buf += d.byteLength; } }
  bufferSubData(t, o, d, so = 0, n = 0) { const v = so || n ? d.subarray(so, n ? so + n : undefined) : d; g.BufferSubData(t, o, v.byteLength, v); this.stat.buf += v.byteLength; }
  pixelStorei(p, v) { if (p === 37440) this.flip = v ? 1 : 0; else if (p === 37441 || p === 37443) return; else g.PixelStorei(p, +v); }
  texImage2D(t, l, f, ...a) { if (a.length <= 3) { const q = pixels(a[2], this.flip); g.PixelStorei(3317, 1); g.TexImage2D(t, l, f, q.w, q.h, 0, 6408, 5121, q.d); } else { let [w, ht, b, fm, ty, d] = a; if (d && this.flip) d = flipRows(d, w, ht, fm); g.TexImage2D(t, l, f, w, ht, b, fm, ty, d || null); } }
  texSubImage2D(t, l, x, y, ...a) { if (a.length <= 3) { const q = pixels(a[2], this.flip); this.stat.tex += q.d.length; g.PixelStorei(3317, 1); g.TexSubImage2D(t, l, x, y, q.w, q.h, 6408, 5121, q.d); } else { let [w, ht, fm, ty, d] = a; if (img(d)) { d = pixels(d, this.flip).d; g.PixelStorei(3317, 1); fm = 6408; } else if (d && this.flip) d = flipRows(d, w, ht, fm); this.stat.tex += d?.byteLength || 0; g.TexSubImage2D(t, l, x, y, w, ht, fm, ty, d || null); } }
  clearDepth(d) { g.ClearDepthf(d); } depthRange(a, b) { g.DepthRangef(a, b); }
  drawArrays(m, f, n) { this.stat.calls++; this.stat.tri += n / 3; g.DrawArrays(m, f, n); } drawArraysInstanced(m, f, n, k) { this.stat.calls++; this.stat.tri += (n / 3) * k; g.DrawArraysInstanced(m, f, n, k); }
  drawElements(m, n, t, o) { this.stat.calls++; this.stat.tri += n / 3; g.DrawElements(m, n, t, o); } drawElementsInstanced(m, n, t, o, k) { this.stat.calls++; this.stat.tri += (n / 3) * k; g.DrawElementsInstanced(m, n, t, o, k); }
  fenceSync() { return {}; } clientWaitSync() { return 37146; } deleteSync() {} getSyncParameter() { return 37145; } getError() { return g.GetError(); }
  uniformBlockBinding(p, a, b) { g.UniformBlockBinding(h(p), a, b); } getUniformBlockIndex(p, n) { return g.GetUniformBlockIndex(h(p), n); }
  clearBufferfv(a, b, v) { g.ClearBufferfv(a, b, Float32Array.from(v)); } clearBufferiv(a, b, v) { g.ClearBufferiv(a, b, Int32Array.from(v)); } clearBufferuiv(a, b, v) { g.ClearBufferuiv(a, b, Uint32Array.from(v)); }
}
for (const n of ['Buffer', 'Framebuffer', 'Renderbuffer', 'Texture', 'VertexArray', 'Query']) { GL.prototype['create' + n] = () => new Obj(g['Gen' + n]()); GL.prototype['delete' + n] = (o) => { if (o && o.h) { g['Del' + n](o.h); } }; }
for (const k of ['1f', '1i', '1ui', '2f', '2i', '3f', '3i', '4f', '4i']) GL.prototype['uniform' + k] = (l, ...a) => l && g['Uniform' + k](l.h, ...a);
for (const k of [1, 2, 3, 4]) { for (const [s, A] of [['fv', Float32Array], ['iv', Int32Array], ['uiv', Uint32Array]]) GL.prototype['uniform' + k + s] = (l, v) => l && g['Uniform' + k + s](l.h, v.length / k, v instanceof A ? v : A.from(v)); GL.prototype['vertexAttrib' + k + 'fv'] = (i, v) => g['VertexAttrib' + k + 'fv'](i, Float32Array.from(v)); if (k > 1) GL.prototype['uniformMatrix' + k + 'fv'] = (l, t, v) => l && g['UniformMatrix' + k + 'fv'](l.h, v.length / k / k, t, v instanceof Float32Array ? v : Float32Array.from(v)); }
for (const n of Object.keys(g)) { const j = n[0].toLowerCase() + n.slice(1); if (!(j in GL.prototype)) GL.prototype[j] = g[n]; }
module.exports = { GL, g };
