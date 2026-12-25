/* Runs inside headless Chrome: compiles a fragment shader and renders it tile by tile. */
(() => {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: false, antialias: false, preserveDrawingBuffer: true });
  if (!gl) throw new Error('WebGL2 is not available in this browser.');
  const programs = new Map();
  let textures = {};

  const compile = (type, source) => {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
    return shader;
  };

  window.artProgram = (name, fragment) => {
    const program = gl.createProgram();
    gl.attachShader(program, compile(gl.VERTEX_SHADER, '#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'));
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, fragment));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
    programs.set(name, program);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    return true;
  };

  /* Text and marks painted on the concrete, drawn with canvas and sampled in the shader. */
  window.artTexture = async (name, width, height, draw) => {
    const c = Object.assign(document.createElement('canvas'), { width, height });
    const ctx = c.getContext('2d');
    await new Function('ctx', 'w', 'h', `return (async () => { ${draw} })()`)(ctx, width, height);
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    textures[name] = texture;
    return true;
  };

  window.artTile = (name, { width, height, x, y, tw, th, uniforms = {} }) => {
    const program = programs.get(name);
    if (canvas.width !== tw || canvas.height !== th) Object.assign(canvas, { width: tw, height: th });
    gl.viewport(0, 0, tw, th);
    gl.useProgram(program);
    const a = gl.getAttribLocation(program, 'a');
    gl.enableVertexAttribArray(a);
    gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    gl.uniform2f(gl.getUniformLocation(program, 'uSize'), width, height);
    /* y is measured from the top, as in an image */
    gl.uniform2f(gl.getUniformLocation(program, 'uTile'), x, height - y - th);
    let unit = 0;
    for (const [key, texture] of Object.entries(textures)) {
      const at = gl.getUniformLocation(program, key);
      if (!at) continue;
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.uniform1i(at, unit++);
    }
    for (const [key, value] of Object.entries(uniforms)) {
      const at = gl.getUniformLocation(program, key);
      if (!at) continue;
      if (Array.isArray(value)) gl[`uniform${value.length}f`](at, ...value);
      else gl.uniform1f(at, value);
    }
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    const pixels = new Uint8Array(tw * th * 4);
    gl.readPixels(0, 0, tw, th, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
    let binary = '';
    for (let i = 0; i < pixels.length; i += 32768) binary += String.fromCharCode.apply(null, pixels.subarray(i, i + 32768));
    return btoa(binary);
  };
})();
