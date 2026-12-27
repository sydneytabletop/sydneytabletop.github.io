/* Crinkled foil, drawn live.
   Pass 1 folds a sheet of foil into a height map once and stores its surface normals.
   Pass 2 lights that surface from wherever the pointer (or scroll) says the light is.
   The canvas is laid over the printed pack with mix-blend-mode: hard-light, so 50% grey = no change. */
window.Foil = (function () {
  const VS = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
  const HEIGHT = `
precision highp float;varying vec2 v;uniform vec2 px;uniform float mode;
float h1(float n){return fract(sin(n*12.71)*437.585);}
vec2 h2(vec2 p){p=mod(p,97.);vec3 a=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));a+=dot(a,a.yzx+33.33);return fract((a.xx+a.yz)*a.zy)*2.-1.;}
float n2(vec2 p){vec2 i=floor(p),f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.);
 return mix(mix(dot(h2(i),f),dot(h2(i+vec2(1,0)),f-vec2(1,0)),u.x),mix(dot(h2(i+vec2(0,1)),f-vec2(0,1)),dot(h2(i+vec2(1,1)),f-vec2(1,1)),u.x),u.y);}
float soft(float x,float k){return sqrt(x*x+k*k);}
/* straight creases, each one fading in and out along its length */
float folds(vec2 p,float seed,float freq){float h=0.;
 for(int i=0;i<9;i++){float f=float(i)+seed;float a=h1(f)*6.283;vec2 n=vec2(cos(a),sin(a));
  float d=dot(p-vec2(h1(f+3.)*1.,h1(f+5.)*1.55),n)*freq;
  d+=n2(p*3.+f)*.35;
  d=abs(mod(d+1.,2.)-1.);
  h+=soft(d-.5,.018)*(.35+.65*smoothstep(-.25,.35,n2(p*2.3+f*7.)));}
 return h/9.;}
float H(vec2 q){ /* q.x 0..1, q.y 0..aspect, top = 0 */
 float A=px.y/px.x;float h=0.;
 vec2 w=q+vec2(n2(q*3.),n2(q*3.+9.))*.05;
 if(mode<.5){
  float T=.105,B=A-.105;
  float body=smoothstep(T-.012,T+.05,q.y)*smoothstep(B+.012,B-.05,q.y);
  /* puffed pillow */
  float puff=pow(max(0.,1.-pow(abs(q.x-.5)*2.,5.)),.6)*pow(max(0.,sin(3.14159*clamp((q.y-T)/(B-T),0.,1.))),.32);
  h+=puff*.05;
  /* the stack of cards pushing through */
  vec2 c=abs(q-vec2(.5,A*.5))-vec2(.40,A*.5-.225);
  float d=length(max(c,0.))+min(max(c.x,c.y),0.);
  h+=smoothstep(.055,-.02,d)*.012*body;
  /* gathers running out of each crimp */
  float et=(q.y-T),eb=(B-q.y);
  float gt=exp(-max(et,0.)*8.5),gb=exp(-max(eb,0.)*8.5);
  float fan=(q.x-.5)*(1.-.35*min(min(et,eb)*3.,1.));
  h+=(abs(n2(vec2(fan*17.+n2(q*4.)*.8,q.y*1.3)))*.05+abs(n2(vec2(fan*37.,q.y*2.)))*.018)*(gt+gb)*body;
  /* long lazy creases plus finer crumple, strongest near the edges */
  float edge=1.-puff;
  h+=folds(w,2.,3.)*(.05+.05*edge)*body;
  h+=folds(w*1.7+3.,31.,4.)*(.012+.03*edge)*body;
  h+=n2(w*9.)*.006*body+n2(w*26.)*.0009*body;
  /* crimps: pressed vertical ribs with one flat line across */
  float crimp=1.-body;float ribs=sin(q.x*6.28318*62.);
  h+=crimp*ribs*.0024+crimp*n2(q*vec2(5.,2.))*.022;
 }else{
  h+=folds(w,2.,3.2)*.085+folds(w*1.9+3.,31.,4.)*.04+n2(w*8.)*.008+n2(w*3.)*.03;
 }
 return h;}
vec2 pk(float x){x=clamp(x*.125+.5,0.,.99999)*255.;return vec2(floor(x)/255.,fract(x));}
void main(){vec2 q=vec2(gl_FragCoord.x,px.y-gl_FragCoord.y)/px.x;float e=1.5/px.x;
 vec2 g=vec2(H(q+vec2(e,0))-H(q-vec2(e,0)),H(q+vec2(0,e))-H(q-vec2(0,e)))/(2.*e);gl_FragColor=vec4(pk(g.x),pk(g.y));}`;
  const LIGHT = `
precision highp float;varying vec2 v;uniform sampler2D t;uniform vec2 l;uniform float A;uniform float holo;uniform float amt;
float up(vec2 c){return (c.x*255.+c.y)/255.*8.-4.;}
float band(float x,float c,float w,float s){return smoothstep(c-w-s,c-w,x)*smoothstep(c+w+s,c+w,x);}
vec3 hue(float h){return clamp(abs(mod(h*6.+vec3(0,4,2),6.)-3.)-1.,0.,1.);}
void main(){vec4 s=texture2D(t,v);vec2 g=vec2(up(s.xy),up(s.zw));
 vec3 n=normalize(vec3(-g*.95,1.));
 vec2 q=vec2(v.x-.5,(1.-v.y)*A-.5*A);
 vec3 view=normalize(vec3(-q*.35,1.));
 vec3 r=reflect(-view,n);
 float x=r.x*.86-r.y*.5+l.x*.55, y=r.y*.86+r.x*.3-l.y*.45;
 /* a bright room: one window, one long tube, a dark doorway */
 float lum=.52+.12*(-y);
 lum+=.62*band(x,-.36,.10,.10)*smoothstep(.9,-.2,y);
 lum+=.42*band(x,.18,.045,.07);
 lum+=.40*band(y,-.55,.10,.15);
 lum-=.27*band(x,-.06,.05,.12);
 lum-=.16*band(x,.6,.12,.2);
 lum-=.18*band(y,.42,.1,.25);
 float hot=smoothstep(.72,1.1,lum);
 vec3 rb=hue(fract(x*1.5+y*.7+q.y*.25+l.x*.3));
 float ir=holo*(.42+.4*smoothstep(.42,.8,lum))*(1.-hot*.6);
 vec3 c=vec3(lum);
 c=mix(c,c*.5+rb*.62*(.3+lum),ir);
 c+=hot*.25;
 c=mix(vec3(.5),c,amt);
 gl_FragColor=vec4(clamp(c,0.,1.),1.);}`;
  function prog(gl, fs) {
    const p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]]) {
      const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o);
      if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o));
      gl.attachShader(p, o);
    }
    gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p); return p;
  }
  return function (canvas, opt) {
    opt = Object.assign({ mode: 0, holo: .8, amount: 1 }, opt);
    const gl = canvas.getContext('webgl', { preserveDrawingBuffer: true, antialias: false, alpha: false });
    if (!gl) return null;
    let a, b;
    try { a = prog(gl, HEIGHT); b = prog(gl, LIGHT); } catch (e) { return null; }
    const W = canvas.width, Hh = canvas.height;
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.disable(gl.DITHER); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, W, Hh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const [k, x] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, x);
    const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    gl.viewport(0, 0, W, Hh);
    gl.useProgram(a); gl.uniform2f(gl.getUniformLocation(a, 'px'), W, Hh); gl.uniform1f(gl.getUniformLocation(a, 'mode'), opt.mode);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.useProgram(b);
    const u = n => gl.getUniformLocation(b, n);
    gl.uniform1i(u('t'), 0); gl.uniform1f(u('A'), Hh / W); gl.uniform1f(u('holo'), opt.holo); gl.uniform1f(u('amt'), opt.amount);
    const l = u('l');
    return { light(x, y) { gl.uniform2f(l, x, y); gl.drawArrays(gl.TRIANGLES, 0, 3); } };
  };
})();
