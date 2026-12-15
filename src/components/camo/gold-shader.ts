// Copied from personalsite.pen (shaders/gold-camo.glsl). Keep the two in sync.
export const goldShader = /* glsl */ `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
/** @resolution */
uniform vec2 u_resolution;
/** @time */
uniform float u_time;
/** @label Speed
 * @default 1
 * @range 0, 4 */
uniform float u_speed;
/** @label Pattern size (px)
 * @default 420
 * @range 60, 900 */
uniform float u_size;
/** @label Relief
 * @default 1.2
 * @range 0, 4 */
uniform float u_relief;
/** @label Reflection bands
 * @default 2.4
 * @range 0.5, 8 */
uniform float u_bands;
/** @label Plate sheen
 * @default 0
 * @range 0, 4 */
uniform float u_sweep;
/** @label Brushed grain
 * @default 0.06
 * @range 0, 0.6 */
uniform float u_brush;
/** @label Plate seams
 * @default 0
 * @range 0, 1 */
uniform float u_panels;
/** @label Plate height (px)
 * @default 120
 * @range 40, 400 */
uniform float u_panel;
/** @label Dither
 * @default 0
 * @range 0, 1 */
uniform float u_dither;
/** @label Dither cell (px)
 * @default 3
 * @range 1, 8 */
uniform float u_cell;
/** @label Seed
 * @default 4
 * @range 0, 50 */
uniform float u_seed;
/** @label Fade to ground
 * @default 1
 * @range 0, 1 */
uniform float u_fade;
/** @label Ground
 * @color
 * @default #050506 */
uniform vec3 u_bg;
/** @label Shadow
 * @color
 * @default #1c0f03 */
uniform vec3 u_shadow;
/** @label Deep gold
 * @color
 * @default #7a4a0c */
uniform vec3 u_deep;
/** @label Gold
 * @color
 * @default #d4971f */
uniform vec3 u_gold;
/** @label Shine
 * @color
 * @default #ffdf7a */
uniform vec3 u_shine;

float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);
  return mix(mix(hash(i),hash(i+vec2(1.0,0.0)),f.x),mix(hash(i+vec2(0.0,1.0)),hash(i+vec2(1.0,1.0)),f.x),f.y);}
float fbm(vec2 p){float v=0.0,a=0.5;for(int i=0;i<4;i++){v+=a*noise(p);p*=2.03;a*=0.5;}return v;}
float bayer2(vec2 a){a=floor(a);return fract(a.x/2.0+a.y*a.y*0.75);}
float bayer8(vec2 a){return bayer2(0.25*a)*0.0625+bayer2(0.5*a)*0.25+bayer2(a);}

// Slow liquid surface. The warp keeps the ripples long and smooth like poured metal.
float field(vec2 q,float tm){
  vec2 w=vec2(fbm(q*0.9+tm*0.03),fbm(q*0.9+vec2(5.2,1.3)-tm*0.02));
  return fbm(q*0.8+w*1.3+vec2(0.0,tm*0.012));
}
vec3 ramp(float x){
  vec3 c=mix(u_shadow,u_deep,smoothstep(0.0,0.3,x));
  c=mix(c,u_gold,smoothstep(0.25,0.6,x));
  c=mix(c,u_shine,smoothstep(0.55,0.85,x));
  return mix(c,vec3(1.0,0.98,0.9),smoothstep(0.88,1.0,x)*0.85);
}

void main(){
  vec2 px=gl_FragCoord.xy;
  px.y=u_resolution.y-px.y;
  float dith=step(0.5,u_dither);
  vec2 cp=mix(px,(floor(px/u_cell)+0.5)*u_cell,dith);
  float t=cp.y/u_resolution.y;
  float tm=u_time*u_speed;
  vec2 q=(cp-vec2(u_resolution.x*0.5,0.0))/u_size*vec2(0.7,1.25)+u_seed;
  float h=field(q,tm);
  float e=0.012;
  vec2 g=(vec2(field(q+vec2(e,0.0),tm),field(q+vec2(0.0,e),tm))-h)/e;
  vec3 n=normalize(vec3(-g*u_relief,1.0));
  vec3 r=reflect(vec3(0.0,0.0,-1.0),n);
  // A studio of light strips, reflected. This is what makes it read as polished metal.
  // Brushed grain runs along x. The sheen term lights a flat plate when the relief is low.
  vec2 uv=cp/u_resolution.y;
  float grain=noise(vec2(cp.x*0.006,cp.y*0.8))*0.6+noise(vec2(cp.x*0.02,cp.y*2.3))*0.4;
  float a=r.y*1.4+r.x*0.6+tm*0.15+(uv.x*0.45-uv.y*0.8)*u_sweep+(grain-0.5)*u_brush*0.5;
  // Machined plates, laid like bricks. Each one tilts a little, so it catches the light differently.
  float prow=floor(cp.y/u_panel);
  float pw=u_panel*(1.6+2.2*hash(vec2(prow,3.1)));
  float pxo=cp.x+hash(vec2(prow,7.7))*pw;
  vec2 pid=vec2(floor(pxo/pw),prow);
  vec2 pf=vec2(fract(pxo/pw)*pw,fract(cp.y/u_panel)*u_panel);
  vec2 pe=min(pf,vec2(pw,u_panel)-pf);
  a+=(hash(pid)-0.5)*0.35*u_panels;
  float lum=0.2+0.66*pow(0.5+0.5*sin(a*3.14159*u_bands),1.3);
  vec3 l=normalize(vec3(cos(tm*0.2)*0.5,-0.45,0.75));
  float spec=pow(max(dot(n,normalize(l+vec3(0.0,0.0,1.0))),0.0),90.0);
  lum=clamp(lum+spec*0.9,0.0,1.0);
  lum*=1.0-u_brush*0.5+u_brush*grain;
  float seam=1.0-smoothstep(0.0,1.2,min(pe.x,pe.y));
  float bevel=(1.0-smoothstep(1.2,3.5,min(pf.x,pf.y)))*(1.0-seam);
  float rib=step(0.78,hash(pid+11.0))*step(8.0,pe.y);
  lum+=(bevel*0.22+rib*(fract(pf.x/9.0)-0.5)*0.2)*u_panels;
  lum=clamp(mix(lum,lum*0.35,seam*u_panels),0.0,1.0);
  float fade=u_fade*smoothstep(0.25,0.95,t);
  vec3 smoothCol=mix(ramp(lum),u_bg,fade);
  float lv=lum*(1.0-fade)*4.0;
  float qv=(floor(lv)+step(bayer8(floor(px/u_cell)),fract(lv)))/4.0;
  vec3 ditherCol=mix(u_bg,ramp(qv),step(0.1,qv));
  vec3 col=mix(smoothCol,ditherCol,dith);
  col+=(hash(px+u_seed)-0.5)*0.025*(1.0-dith);
  gl_FragColor=vec4(col,1.0);
}
`;
