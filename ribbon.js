// The portrait ribbon shares its sampled surface with the Canvas 2D fallback.
// Send one strip of heights to the GPU, then draw all strokes and particles in two calls.
window.createRibbon = async canvas => {
  const gl = canvas.getContext('webgl2', {
    alpha: true, antialias: false, depth: false, stencil: false,
    powerPreference: 'low-power', failIfMajorPerformanceCaveat: true
  });
  if (!gl) return null;
  const parallel = gl.getExtension('KHR_parallel_shader_compile');

  const vertex = `#version 300 es
    precision highp float;
    precision highp int;
    uniform highp sampler2D surface;
    uniform vec2 size;
    uniform float time, density;
    uniform int steps, lines, meshCount;
    uniform bool particles, compact;
    out vec4 tint;
    out float offset;
    flat out float radius;
    flat out int kind;

    vec3 ink(float x) {
      vec3 a = compact ? vec3(50,139,255) : vec3(22,53,141);
      vec3 b = compact ? vec3(19,109,255) : vec3(7,23,72);
      vec3 color = mix(a,b,min(1.,x/.28));
      color = mix(color,vec3(25,101,255),clamp((x-.28)/.2,0.,1.));
      color = mix(color,vec3(36,154,255),clamp((x-.48)/.17,0.,1.));
      color = mix(color,vec3(32,66,237),clamp((x-.65)/.12,0.,1.));
      color = mix(color,vec3(119,98,250),clamp((x-.77)/.11,0.,1.));
      return mix(color,vec3(47,132,255),max(0.,(x-.88)/.12))/255.;
    }

    vec4 sampleAt(int i) {
      return texelFetch(surface,ivec2(clamp(i,0,steps),0),0);
    }
    vec4 heightAt(float u) {
      float i = u * float(steps);
      return mix(sampleAt(int(floor(i))),sampleAt(int(floor(i))+1),fract(i));
    }
    vec2 stroke() {
      int id = gl_InstanceID;
      int i = gl_VertexID / 2;
      float u = float(i)/float(steps);
      vec4 h = sampleAt(i);
      float y;
      float side = (gl_VertexID % 2 == 0) ? -1. : 1.;
      tint.rgb = mix(ink(u),vec3(.42,.94,1.),h.w*.48);
      if (id < 2) {
        kind = 0;
        offset = side * 40.;
        tint.a = (id == 0 ? 1. : .65)*(1.+.54*h.w);
        y = id == 0 ? h.x : h.y;
      } else {
        kind = 1;
        offset = side * 2.5;
        int row = id - 2;
        bool upper = row >= lines;
        float f = float(upper ? (row-lines)*3 : row) / float(lines);
        float v = f*f;
        y = upper ? h.x - h.z * f * .4 : mix(h.y,h.x,v) - h.z*v*(1.-v)*1.9;
        tint.a = upper ? .22*(1.-f) : .07+.16*(1.-f);
      }
      return vec2(u*size.x,y*size.y+offset);
    }

    // Stable seeds keep each speck on its own path as the surface moves.
    vec3 seed(float n) {
      vec3 p = fract((n+1.)*vec3(.1031,.11369,.13787));
      p += dot(p,p.yzx+19.19);
      return fract((p.xxy+p.yxx)*p.zyx);
    }
    vec2 particle() {
      int id = gl_VertexID;
      vec2 p;
      float diameter;
      kind = 2;
      if (id < meshCount) {
        int rows = lines + lines/2 - 1;
        int j = id % rows;
        float x = (float(id/rows-1)+fract(time*1.7)) * (compact ? 4. : 5.);
        float u = x/size.x;
        vec4 h = heightAt(u);
        bool lower = j >= lines;
        float v = float(lower ? j-lines+1 : j)/float(lines);
        float y = lower ? h.y-h.z*v-.34*v*v : h.x+h.z*v+.2*v*v;
        p = vec2(x,y*size.y);
        diameter = lower ? 1.16 : .72+1.15*(1.-v);
        float strength = compact ? .75 : .14+.77/(1.+exp(23.*(.43-u)))+.24*h.w;
        tint = vec4(u>.77 ? vec3(.66,.60,1.) : vec3(.40,.75,1.), strength*(lower ? .48 : .62));
      } else {
        int i = id-meshCount;
        vec3 s = seed(float(i));
        float u = fract(s.x+time*.017);
        vec4 h = heightAt(u);
        float v = s.y-.5;
        p = vec2(u, (i%2==1 ? h.x : h.y) + h.z*v + v*v*v*.92) * size;
        diameter = pow(s.z,4.)*1.7+.55;
        tint = vec4(i%3==0 ? vec3(.70,.86,1.) : vec3(.41,.67,1.),
          (.52+.38*sin(float(i)+time*1.4)) * ((compact||u>.43) ? 1. : .27));
        if (i%97==0) { kind=3; diameter=16.; }
      }
      radius = diameter*density*.55;
      gl_PointSize = ceil(radius*2.+2.);
      return p;
    }
    void main() {
      offset = 0.;
      radius = 0.;
      gl_PointSize = 1.;
      vec2 p = particles ? particle() : stroke();
      gl_Position = vec4(p/size*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
    }`;

  const fragment = `#version 300 es
    precision highp float;
    in vec4 tint;
    in float offset;
    flat in float radius;
    flat in int kind;
    uniform float density;
    out vec4 pixel;
    void main() {
      vec3 rgb = tint.rgb;
      float alpha = tint.a;
      if (kind < 2) {
        // Derivatives keep the lines equally fine on steep slopes and retina displays.
        float slope = length(vec2(dFdx(offset), dFdy(offset)));
        float d = abs(offset)/max(.01,slope*density);
        if (kind == 0) {
          alpha *= .48*exp(-d*1.9) + .33*exp(-d*.38) + .105*exp(-d*.078);
        } else {
          alpha *= clamp(.5+(.275-d)*density,0.,1.);
        }
      } else {
        float d = length(gl_PointCoord-.5)*ceil(radius*2.+2.);
        if (kind == 3) {
          rgb = mix(vec3(.88,.97,1.),vec3(.07,.38,1.),smoothstep(0.,.38,d/radius));
          alpha *= pow(max(0.,1.-d/radius),1.9);
        } else {
          alpha *= clamp(.5+radius-d,0.,1.);
        }
      }
      pixel = vec4(rgb*alpha,alpha);
    }`;
  const program = gl.createProgram();
  for (const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader,source);
    gl.compileShader(shader);
    gl.attachShader(program,shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  // Querying LINK_STATUS too early can block input while the driver compiles.
  while (parallel && !gl.isContextLost() && !gl.getProgramParameter(program,parallel.COMPLETION_STATUS_KHR)) {
    await new Promise(requestAnimationFrame);
  }
  if (gl.isContextLost()) return null;
  if (!gl.getProgramParameter(program,gl.LINK_STATUS)) {
    console.warn('Ribbon rendering fell back to Canvas 2D.',gl.getProgramInfoLog(program));
    gl.deleteProgram(program);
    return null;
  }
  gl.useProgram(program);
  const loc = name => gl.getUniformLocation(program,name);
  const size = loc('size'), density = loc('density'), compact = loc('compact');
  const steps = loc('steps'), lines = loc('lines'), count = loc('meshCount');
  const clock = loc('time'), particles = loc('particles');
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE,gl.ONE);
  const surface = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D,surface);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
  let rows, samples, points, dust;
  return {
    resize(w,h,dpr,small,n) {
      rows = small ? 38 : 58;
      samples = n+1;
      points = (Math.ceil(w/(small?4:5))+1)*(rows*1.5-1);
      dust = Math.ceil(w*2.5);
      gl.viewport(0,0,canvas.width,canvas.height);
      gl.uniform2f(size,w,h);
      gl.uniform1f(density,dpr);
      gl.uniform1i(compact,Number(small));
      gl.uniform1i(steps,n);
      gl.uniform1i(lines,rows);
      gl.uniform1i(count,points);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,samples,1,0,gl.RGBA,gl.FLOAT,null);
    },
    draw(data,t) {
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,samples,1,gl.RGBA,gl.FLOAT,data);
      gl.uniform1f(clock,t);
      gl.uniform1i(particles,0);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,samples*2,2+rows+Math.ceil(rows/3));
      gl.uniform1i(particles,1);
      gl.drawArrays(gl.POINTS,0,points+dust);
    }
  };
};
