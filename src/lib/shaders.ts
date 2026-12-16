/** Sdílené GLSL. Všechny shadery zapisují logaritmickou hloubku. */

export const NOISE = /* glsl */ `
float hash13(vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float vnoise(vec3 p){
  vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(mix(hash13(i),hash13(i+vec3(1,0,0)),f.x),mix(hash13(i+vec3(0,1,0)),hash13(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash13(i+vec3(0,0,1)),hash13(i+vec3(1,0,1)),f.x),mix(hash13(i+vec3(0,1,1)),hash13(i+vec3(1,1,1)),f.x),f.y),f.z);
}
float fbm(vec3 p, int oct){ float s=0., a=.5; for(int i=0;i<8;i++){ if(i>=oct) break; s+=a*vnoise(p); p=p*2.03+vec3(7.1,3.7,11.3); a*=.5; } return s; }
`;

const VERT_LOG_PARS = `#include <common>\n#include <logdepthbuf_pars_vertex>`;
const FRAG_LOG_PARS = `#include <common>\n#include <logdepthbuf_pars_fragment>`;

/* ------------------------------ Povrch tělesa ------------------------------ */
export const bodyVertex = /* glsl */ `
${VERT_LOG_PARS}
uniform mat3 uRot;
varying vec2 vUv; varying vec3 vP; varying vec3 vN; varying vec3 vObj;
void main(){
  vUv = uv; vObj = position;
  vP = uRot * position; vN = uRot * normal;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  #include <logdepthbuf_vertex>
}`;

const SHADOWS = /* glsl */ `
uniform vec4 uOcc[4];
uniform vec3 uRing; // vnitřní, vnější poloměr, síla
uniform sampler2D uRingMap;
uniform vec3 uPole;
float sphereShadow(vec3 P, vec3 L, vec4 o){
  if(o.w <= 0.) return 1.;
  vec3 v = o.xyz - P; float t = dot(v, L);
  if(t <= 0.) return 1.;
  float d = length(v - t*L);
  return smoothstep(o.w*.72, o.w*1.28, d);
}
float bodyShadow(vec3 P, vec3 L){
  float s = 1.;
  for(int i=0;i<4;i++) s *= sphereShadow(P, L, uOcc[i]);
  if(uRing.z > 0.){
    float t = -dot(P, uPole) / dot(L, uPole);
    if(t > 0.){
      float r = length(P + t*L);
      float u = (r - uRing.x) / (uRing.y - uRing.x);
      if(u > 0. && u < 1.) s *= 1. - uRing.z * texture2D(uRingMap, vec2(u, .5)).a;
    }
  }
  return s;
}`;

export const bodyFragment = /* glsl */ `
${FRAG_LOG_PARS}
${NOISE}
varying vec2 vUv; varying vec3 vP; varying vec3 vN; varying vec3 vObj;
uniform sampler2D uMap, uNight, uNormal, uSpec, uClouds;
uniform vec3 uSun, uCam, uTint, uRim;
uniform float uTime, uBump, uSoft, uAmbient, uDetail, uCloudShift, uHover, uSat, uTexel;
uniform int uStyle; // 0 skála, 1 Země, 2 plyn, 3 Neptun, 4 Uran, 5 Venuše
${SHADOWS}
float lum(vec2 uv){ return dot(texture2D(uMap, uv).rgb, vec3(.333)); }
void main(){
  #include <logdepthbuf_fragment>
  vec3 N = normalize(vN), L = uSun;
  vec3 V = normalize(uCam - vP);
  vec3 east = normalize(cross(uPole, N) + vec3(1e-6)), north = cross(N, east);
  vec2 uv = vUv;

  if(uStyle == 2 || uStyle == 3 || uStyle == 5){
    // jemné víření oblačnosti
    vec3 p = vObj * vec3(6., 22., 6.);
    float w1 = fbm(p + vec3(uTime*.02, 0., uTime*.013), 4) - .47;
    float w2 = fbm(p*2.7 - vec3(0., uTime*.02, uTime*.03), 4) - .47;
    float k = uStyle == 5 ? .006 : .0035;
    uv += vec2(w1 + w2*.5, w2*.45) * k;
  }
  vec3 col = texture2D(uMap, uv).rgb;
  col = mix(vec3(dot(col, vec3(.3,.59,.11))), col, uSat) * uTint;

  if(uBump > 0.){
    float e = uTexel;
    float gx = lum(uv + vec2(e, 0.)) - lum(uv - vec2(e, 0.));
    float gy = lum(uv + vec2(0., e)) - lum(uv - vec2(0., e));
    float polar = sqrt(max(0., 1. - pow(dot(N, uPole), 2.)));
    N = normalize(N - uBump * (gx * east * polar + gy * north));
  }
  float ocean = 0.;
  if(uStyle == 1){
    vec3 n = texture2D(uNormal, uv).xyz * 2. - 1.;
    N = normalize(N + (n.x * east + n.y * north) * 1.3);
    ocean = texture2D(uSpec, uv).r;
  }
  if(uDetail > 0.){
    // zblízka textura nestačí: doplníme procedurální strukturu ukotvenou k povrchu
    float f = fbm(vObj * 900., 6) - .5;
    float f2 = fbm(vObj * 140. + 3., 3) - .5;
    col *= 1. + uDetail * (1. - ocean*.85) * (f*.9 + f2*.5);
    float f3 = fbm(vObj * 900. + uSun * .6, 3) - .5;
    N = normalize(N + uDetail * (1. - ocean) * east * (f - f3) * .5);
  }
  if(uStyle == 2 || uStyle == 5){
    float t = fbm(vObj * vec3(26., 90., 26.) + vec3(uTime*.03), 5) - .47;
    col *= 1. + t * .22;
  }
  if(uStyle == 3){
    // bílé metanové mraky a Velká tmavá skvrna
    float lat = vObj.y;
    float s = fbm(vObj*vec3(5., 60., 5.) + vec3(uTime*.02,0.,0.), 5);
    float band = exp(-pow((lat+.42)*9.,2.)) + .7*exp(-pow((lat-.36)*10.,2.)) + .35*exp(-pow((lat+.05)*8.,2.));
    float patchy = smoothstep(.46, .66, fbm(vObj*vec3(3.,5.,3.)+9., 4));
    vec2 q = vec2((vUv.x - .38) * 6.2832 * .9, (lat + .34) * 1.15);
    float spot = length(q * vec2(1., 1.9));
    col *= mix(.42, 1., smoothstep(.17, .3, spot + .05*(s-.5)));
    float rimCloud = exp(-pow((length((q+vec2(0.,.1))*vec2(.9,2.2)) - .27)*16., 2.)) * step(q.y, -.04);
    col = mix(col, vec3(.92,.96,1.), clamp(smoothstep(.5,.75,s)*band*patchy*.9 + rimCloud*.65*smoothstep(.3,.6,s), 0., .9));
  }
  if(uStyle == 4) col = mix(col, vec3(.86,.97,.98), .28*smoothstep(.3, 1., vObj.y)) * (1. + .05*sin(vObj.y*26.)*(fbm(vObj*vec3(2.,30.,2.),3)));

  float ndl = dot(N, L), g = dot(normalize(vN), L);
  float day = uSoft > 0. ? smoothstep(-uSoft, 1., ndl) * smoothstep(-uSoft, uSoft*1.5, g) * 1.12 : max(ndl, 0.) * smoothstep(-.02, .04, g);
  float sh = bodyShadow(normalize(vN) * length(vP), L);
  float cloudShade = 1.;
  if(uStyle == 1){
    vec2 cuv = uv + vec2(uCloudShift, 0.) + vec2(dot(L, east), dot(L, north)) * .0011 / max(g, .18);
    cloudShade = 1. - .55 * smoothstep(.12, .9, texture2D(uClouds, cuv).r);
  }
  vec3 sunCol = vec3(1., .965, .92) * 1.42;
  // prstencový a úplný stín nechává slabý načervenalý zbytek světla
  vec3 lit = col * sunCol * day * cloudShade * mix(uStyle == 0 ? vec3(.07,.022,.01) : vec3(.05), vec3(1.), sh);
  vec3 outc = lit + col * uAmbient;

  if(uStyle == 1){
    vec3 H = normalize(L + V);
    float nh = max(dot(normalize(vN), H), 0.);
    float spec = (pow(nh, 260.)*1.6 + pow(nh, 40.)*.22) * ocean * cloudShade * smoothstep(0., .15, g) * sh;
    float fres = .25 + .75*pow(1. - max(dot(V, normalize(vN)), 0.), 4.);
    outc += spec * fres * vec3(1., .93, .8) * 1.6;
    vec3 night = texture2D(uNight, uv).rgb;
    float lights = smoothstep(.10, -.12, g);
    float lt = max(night.r, night.g) ;
    outc += pow(vec3(lt), vec3(1.6)) * vec3(1., .72, .36) * 2.6 * lights * (1. - .75*smoothstep(.2,.9, texture2D(uClouds, uv + vec2(uCloudShift,0.)).r));
  }
  // okrajový opar plynných obrů
  float rim = pow(1. - max(dot(normalize(vN), V), 0.), 3.);
  outc = mix(outc, outc*.55 + uRim * day * sh, rim * step(.001, uRim.b));
  outc += uHover * rim * vec3(.35,.5,.8);
  gl_FragColor = vec4(outc, 1.);
}`;

/* ------------------------------ Oblačnost Země ------------------------------ */
export const cloudFragment = /* glsl */ `
${FRAG_LOG_PARS}
${NOISE}
varying vec2 vUv; varying vec3 vP; varying vec3 vN; varying vec3 vObj;
uniform sampler2D uMap; uniform vec3 uSun, uCam, uSunObj; uniform float uDetail, uCloudShift, uAmbient; uniform vec4 uOcc[4];
float cover(vec3 p, float base, int o){
  // velké útvary z družicové mapy, jednotlivé kupy dopočítané
  float cum = smoothstep(.42, .62, vnoise(p * 55.) * .6 + vnoise(p * 130. + 9.) * .4);
  float b = max(base, cum * .42);
  float f = fbm(p * 260., o) * .6 + fbm(p * 2100. + 5., o - 1) * .4;
  return smoothstep(.40, .80, b * .95 + (f - .45) * 1.9 * smoothstep(.02, .25, b));
}
void main(){
  #include <logdepthbuf_fragment>
  vec3 N = normalize(vN);
  float base = texture2D(uMap, vUv + vec2(uCloudShift, 0.)).r;
  float a = smoothstep(.1, .95, base);
  float shade = 1.;
  if(uDetail > 0.){
    float d = cover(vObj, base, 6);
    float d2 = cover(vObj + uSunObj * .0011, base, 4);
    float d3 = cover(vObj + uSunObj * .0002, base, 5);
    shade = mix(1., clamp(1.08 - max(d2 - d*.6, 0.)*.75 - (d3 - d)*1.1, .4, 1.3), uDetail);
    a = mix(a, d, uDetail);
  }
  float g = dot(N, uSun);
  float day = smoothstep(-.12, .55, g);
  float sh = 1.;
  for(int i=0;i<1;i++){ vec4 o=uOcc[i]; if(o.w>0.){ vec3 v=o.xyz-N; float t=dot(v,uSun); if(t>0.) sh=smoothstep(o.w*.72,o.w*1.28,length(v-t*uSun)); } }
  vec3 warm = mix(vec3(1., .62, .4), vec3(1.,.985,.96), smoothstep(-.02, .32, g));
  vec3 c = warm * (day * sh * shade * 1.22 + uAmbient*.3);
  gl_FragColor = vec4(c, a * .96);
}`;

/* ------------------------------ Atmosféra (jednoduchý rozptyl) ------------------------------ */
export const atmoVertex = /* glsl */ `
${VERT_LOG_PARS}
uniform float uTop;
varying vec3 vPos;
void main(){
  vPos = position * uTop * 1.004;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(vPos, 1.);
  #include <logdepthbuf_vertex>
}`;
export const atmoFragment = /* glsl */ `
${FRAG_LOG_PARS}
varying vec3 vPos;
uniform vec3 uSun, uCam, uTau, uGlow; uniform float uTop, uH, uPower, uMie; uniform vec4 uOcc[4];
float chapman(float X, float h, float c){
  float c2 = sqrt(X + h);
  if(c >= 0.) return c2 / (c2*c + 1.) * exp(-h);
  float x0 = sqrt(max(0., 1. - c*c)) * (X + h);
  float c0 = sqrt(x0);
  return 2.*c0*exp(min(X - x0, 30.)) - c2 / (1. - c2*c) * exp(-h);
}
void main(){
  #include <logdepthbuf_fragment>
  vec3 D = normalize(vPos - uCam);
  // nejbližší přiblížení ke středu – stabilní i z velké dálky
  float tc = -dot(uCam, D);
  vec3 C = uCam + D*tc;
  float d2 = dot(C, C);
  float top2 = uTop*uTop;
  if(d2 > top2) discard;
  float th = sqrt(top2 - d2);
  float t0 = max(tc - th, 0.), t1 = tc + th;
  bool ground = false;
  if(d2 < 1. && tc > 0.){ t1 = tc - sqrt(1. - d2); ground = true; }
  if(t1 <= t0) discard;
  const int N = 22;
  float dt = (t1 - t0) / float(N);
  float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
  float X = 1./uH;
  float od = 0.; vec3 sum = vec3(0.);
  for(int i=0;i<N;i++){
    vec3 P = C + D*(t0 - tc + dt*(float(i) + .25 + .5*j));
    float r = length(P);
    float h = max((r - 1.)/uH, 0.);
    float dens = exp(-h) * dt * X;
    od += dens*.5;
    float ch = min(chapman(X, h, dot(P, uSun)/r), 200.);
    float sh = 1.;
    vec4 o = uOcc[0];
    if(o.w > 0.){ vec3 v=o.xyz-P; float t=dot(v,uSun); if(t>0.) sh=smoothstep(o.w*.72,o.w*1.28,length(v-t*uSun)); }
    sum += dens * sh * exp(-uTau * (ch + od));
    od += dens*.5;
  }
  float mu = dot(D, uSun);
  float ray = .75*(1. + mu*mu);
  float gg = .76; float mie = (1.-gg*gg)/pow(1.+gg*gg-2.*gg*mu, 1.5) * .25;
  vec3 c = sum * (uTau * ray + uMie * mie * vec3(1.,.92,.8)) * uPower;
  c += uGlow * (1. - exp(-od*.05)) * .02;
  vec3 T = exp(-uTau * od);
  gl_FragColor = vec4(c, 1. - dot(T, vec3(.3333)));
}`;

/* ------------------------------ Prstence ------------------------------ */
export const ringVertex = /* glsl */ `
${VERT_LOG_PARS}
uniform mat3 uRot; varying vec3 vP; varying vec2 vXY;
void main(){
  vXY = position.xz; vP = uRot * position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  #include <logdepthbuf_vertex>
}`;
export const ringFragment = /* glsl */ `
${FRAG_LOG_PARS}
${NOISE}
varying vec3 vP; varying vec2 vXY;
uniform sampler2D uMap; uniform vec3 uSun, uCam, uPole; uniform vec2 uRange; uniform int uKind; uniform float uFlat;
float band(float r, float c, float w){ // tenký prstenec bez aliasingu
  float px = fwidth(r); float ww = max(w, px*.7);
  return exp(-pow((r - c)/ww, 2.)) * w/ww;
}
void main(){
  #include <logdepthbuf_fragment>
  float r = length(vXY);
  float u = (r - uRange.x)/(uRange.y - uRange.x);
  if(u < 0. || u > 1.) discard;
  vec4 c = vec4(0.);
  if(uKind == 0){
    c = texture2D(uMap, vec2(u, .5));
    float px = fwidth(u);
    float fine = vnoise(vec3(u*900., 1., 1.))*.6 + vnoise(vec3(u*2600., 4., 1.))*.4;
    c.rgb *= mix(1., .74 + .5*fine, smoothstep(.0016, .0002, px));
    c.a *= mix(1., .82 + .3*fine, smoothstep(.0016, .0002, px));
    c.rgb = pow(c.rgb, vec3(1.15)) * vec3(1.06, 1., .9);
  } else if(uKind == 1){ // Uran
    float a = band(r,1.655,.0016)+band(r,1.672,.0016)+band(r,1.70,.0018)+band(r,1.764,.0026)+band(r,1.80,.0024)+band(r,1.873,.0018)+band(r,1.897,.0022)+band(r,1.924,.0026)+band(r,2.018,.0065)*1.5;
    c = vec4(vec3(.42,.45,.5), min(a, 1.)*.38);
  } else if(uKind == 2){ // Jupiter – jemný prach
    float a = smoothstep(1.4,1.7,r)*.25*smoothstep(1.83,1.75,r) + .8*smoothstep(1.74,1.79,r)*smoothstep(1.815,1.8,r);
    c = vec4(vec3(.72,.5,.36), a*.16);
  } else { // Neptun
    float a = band(r,1.70,.012)*.35 + band(r,2.148,.004)*.8 + band(r,2.537,.004)*(.7+.8*smoothstep(.75,.95,sin(atan(vXY.y,vXY.x)*1.+1.)));
    c = vec4(vec3(.6,.66,.8), min(a,1.)*.42);
  }
  if(uKind != 0) c.a *= smoothstep(45., 10., length(uCam)); // z dálky by se slily v plný kruh
  vec3 V = normalize(uCam - vP);
  float sunSide = dot(uSun, uPole) * dot(V, uPole);
  float el = abs(dot(uSun, uPole));
  float lit = sunSide > 0. ? 1.0 + .9*sqrt(el) : (.22 + .9*el) * (1. - .62*c.a);
  float fwd = pow(max(dot(-V, uSun), 0.), 6.);
  lit += fwd * (1. - c.a) * 1.3;
  // stín planety (zploštělý elipsoid aproximujeme koulí)
  float t = dot(-vP, uSun);
  float sh = 1.;
  if(t > 0.) sh = smoothstep(uFlat*.985, uFlat*1.03, length(-vP - t*uSun));
  gl_FragColor = vec4(c.rgb * (lit * sh * 1.35 + .035), c.a);
}`;

/* ------------------------------ Slunce ------------------------------ */
export const sunFragment = /* glsl */ `
${FRAG_LOG_PARS}
${NOISE}
varying vec3 vObj; varying vec3 vP; varying vec3 vN; varying vec2 vUv;
uniform vec3 uCam; uniform float uTime, uNear;
float cells(vec3 p){ // konvekční buňky: světlý střed, tmavé mezibuněčné uličky
  vec3 i = floor(p), f = fract(p); float a = 9.;
  for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++) for(int z=-1;z<=1;z++){
    vec3 g = vec3(x,y,z); vec3 o = vec3(hash13(i+g), hash13(i+g+17.), hash13(i+g+41.));
    o = .5 + .4*sin(uTime*.35 + 6.28*o); vec3 r = g + o - f; a = min(a, dot(r,r));
  }
  return 1. - sqrt(a);
}
void main(){
  #include <logdepthbuf_fragment>
  vec3 N = normalize(vN), V = normalize(uCam - vP);
  float mu = max(dot(N, V), 0.);
  vec3 p = vObj;
  vec3 w = vec3(fbm(p*3.+uTime*.015,4), fbm(p*3.+5.-uTime*.012,4), fbm(p*3.+9.,4)) - .47;
  float big = fbm(p*5. + w*2.2 + uTime*.01, 5);
  float gran = smoothstep(.2, .8, cells(p*42. + w*3.));
  float fine = uNear > 0. ? smoothstep(.15, .75, cells(p*190. + w*6.)) : .6;
  float lat = abs(p.y);
  float belt = smoothstep(.06,.18,lat)*smoothstep(.62,.4,lat);
  float sp = fbm(p*4.2 + 21., 3) + .13*fbm(p*18.+uTime*.01, 3);
  float spot = smoothstep(.69, .74, sp) * belt;
  float umbra = smoothstep(.725, .77, sp) * belt;
  float fac = smoothstep(.56, .66, sp) * belt * (1.-spot);
  float heat = .5 + .5*(big-.47)*2. + .22*(gran-.5) + .12*(fine-.5)*uNear + .22*fac;
  heat *= mix(1., .48, spot) * mix(1., .4, umbra);
  vec3 c = mix(vec3(.55,.1,.01), vec3(1.,.5,.1), smoothstep(.1,.5,heat));
  c = mix(c, vec3(1.,.9,.62), smoothstep(.5,.95,heat));
  float limb = .42 + .58*pow(mu, .55);
  c *= vec3(limb, limb*limb*.95+.05, limb*limb*limb);
  gl_FragColor = vec4(c * vec3(1.55, 1.32, 1.1), 1.);
}`;

export const coronaVertex = /* glsl */ `
${VERT_LOG_PARS}
varying vec2 vQ; uniform float uSize;
void main(){
  vQ = position.xy * 2. * uSize;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  #include <logdepthbuf_vertex>
}`;
export const coronaFragment = /* glsl */ `
${FRAG_LOG_PARS}
${NOISE}
varying vec2 vQ; uniform float uTime, uSize, uLimb;
void main(){
  #include <logdepthbuf_fragment>
  float r = length(vQ) / uLimb;          // 1 = viditelný okraj disku
  if(r < .97) discard;
  vec2 dir = vQ/max(length(vQ), 1e-4);
  float h = max(r - 1., 0.);
  float rays = fbm(vec3(dir*2.6, uTime*.02 + h*.25), 5);
  float fineR = fbm(vec3(dir*9., uTime*.03 - h*.6), 4);
  float edge = smoothstep(uSize/uLimb, uSize/uLimb*.35, r);
  float cor = exp(-h*2.5)*.42*(.35+1.35*rays) + .05/(.12+h*h*2.8)*(.3+1.1*fineR*rays*2.);
  vec3 c = mix(vec3(1.,.45,.14), vec3(1.,.8,.55), smoothstep(0.,1.2,h)) * cor * edge;
  // protuberance: plazmové smyčky u okraje
  float a = atan(vQ.y, vQ.x);
  float where = smoothstep(.56, .74, fbm(vec3(dir*2.1+3., uTime*.012), 3)+.06);
  float loopn = fbm(vec3(dir*13., h*16. - uTime*.16), 5);
  float prom = where * smoothstep(.42,.62,loopn) * exp(-h*17.) * 2.6;
  float chromo = exp(-h*95.)*1.5;
  c += vec3(1.,.28,.07) * (prom + chromo);
  gl_FragColor = vec4(c, 1.);
}`;

/* ------------------------------ Dráhy ------------------------------ */
export const orbitVertex = /* glsl */ `
${VERT_LOG_PARS}
attribute float aT; attribute float aSide; attribute vec3 aNext;
uniform vec2 uRes; uniform float uWidth; varying float vT; varying float vS;
void main(){
  vT = aT; vS = aSide;
  vec4 a = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  vec4 b = projectionMatrix * modelViewMatrix * vec4(aNext, 1.);
  gl_Position = a;
  // rozšíření čáry na obrazovce; za kamerou směr nemá smysl
  if(a.w > 0. && b.w > 0.){
    vec2 d = (b.xy/b.w - a.xy/a.w) * uRes;
    vec2 n = length(d) > 1e-6 ? normalize(vec2(-d.y, d.x)) : vec2(0.);
    gl_Position.xy += n * aSide * uWidth / uRes * a.w;
  }
  #include <logdepthbuf_vertex>
}`;
export const orbitFragment = /* glsl */ `
${FRAG_LOG_PARS}
varying float vT; varying float vS; uniform vec3 uColor; uniform float uPhase, uOpacity, uBoost, uWidth;
void main(){
  #include <logdepthbuf_fragment>
  float behind = fract(uPhase - vT);      // stopa za planetou je jasnější
  float a = mix(.26, 1., pow(1. - behind, 3.));
  float edge = smoothstep(1., 1. - 1.6/uWidth, abs(vS));
  gl_FragColor = vec4(uColor * (1. + uBoost), a * uOpacity * edge);
}`;
