// Copied from personalsite.pen (shaders/dither-lab.glsl). Keep the two in sync.
export const ditherLabShader = /* glsl */ `#ifdef GL_FRAGMENT_PRECISION_HIGH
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
/** @label Mode (0 aurora, 1 planet, 2 galaxy, 3 ripples, 4 contours, 5 star trails, 6 tiger camo, 7 blob camo, 8 faceted metal)
 * @default 0
 * @range 0, 8 */
uniform float u_mode;
/** @label Pattern scale (camo modes)
 * @default 1
 * @range 0.02, 2 */
uniform float u_scale;
/** @label Blob detail
 * @default 0.35
 * @range 0, 1 */
uniform float u_detail;
/** @label Blob block size (0 off, digital camo)
 * @default 0
 * @range 0, 12 */
uniform float u_block;
/** @label Blob dark threshold
 * @default 0.76
 * @range 0.5, 1 */
uniform float u_cthr;
/** @label Blob base level
 * @default 2
 * @range 1, 4 */
uniform float u_k0;
/** @label Blob level A
 * @default 4
 * @range 1, 4 */
uniform float u_k1;
/** @label Blob level B
 * @default 3
 * @range 1, 4 */
uniform float u_k2;
/** @label Blob level C
 * @default 1
 * @range 1, 4 */
uniform float u_k3;
/** @label Cell size
 * @default 3
 * @range 1, 12 */
uniform float u_cell;
/** @label Seed
 * @default 1
 * @range 0, 50 */
uniform float u_seed;
/** @label Fade to ground
 * @default 1
 * @range 0, 1 */
uniform float u_fade;
/** @label Ground
 * @color
 * @default #0b0c0f */
uniform vec3 u_bg;
/** @label Deep
 * @color
 * @default #121a2a */
uniform vec3 u_deep;
/** @label Mid
 * @color
 * @default #1e2d4c */
uniform vec3 u_mid;
/** @label Light
 * @color
 * @default #324c7e */
uniform vec3 u_light;
/** @label Bright
 * @color
 * @default #5677b4 */
uniform vec3 u_bright;
/** @label Highlights
 * @color
 * @default #dfe7f5 */
uniform vec3 u_star;

float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);
  return mix(mix(hash(i),hash(i+vec2(1.0,0.0)),f.x),mix(hash(i+vec2(0.0,1.0)),hash(i+vec2(1.0,1.0)),f.x),f.y);}
float fbm(vec2 p){float v=0.0,a=0.5;for(int i=0;i<4;i++){v+=a*noise(p);p*=2.03;a*=0.5;}return v;}
float b2(vec2 a){a=floor(a);return fract(a.x/2.0+a.y*a.y*0.75);}
float b4(vec2 a){return b2(0.5*a)*0.25+b2(a);}
float b8(vec2 a){return b4(0.5*a)*0.25+b2(a);}

void main(){
  vec2 cell=floor(gl_FragCoord.xy/u_cell);
  vec2 grid=floor(u_resolution/u_cell);
  cell.y=grid.y-1.0-cell.y;
  vec2 uv=cell/grid;
  float t=uv.y;
  float aspect=grid.x/grid.y;
  vec2 p=vec2(uv.x*aspect,t);
  float tm=u_time*u_speed;
  float L=0.0;
  float hot=0.0;
  float stars=1.0;
  if(u_mode<0.5){
    for(int i=0;i<3;i++){
      float fi=float(i);
      float wob=fbm(vec2(p.x*0.7+fi*5.0+u_seed,t*0.8+tm*0.05));
      float cx=p.x*(1.1+fi*0.5)+wob*2.2+t*0.5;
      float band=pow(0.5+0.5*sin(cx*3.0+fi*2.1+tm*0.15),12.0);
      float ray=0.25+0.75*noise(vec2(p.x*70.0+wob*30.0+fi*9.0,tm*0.4));
      float yb=0.44+0.12*sin(p.x*1.7+fi*1.3+tm*0.08)-fi*0.07;
      float env=(1.0-smoothstep(yb-0.03,yb+0.03,t))*exp(-max(yb-t,0.0)*1.9);
      L+=band*ray*env*1.25;
    }
    L+=0.04;
  }else if(u_mode<1.5){
    vec2 c=vec2(0.82*aspect,0.27);
    vec2 q=(p-c)/0.30;
    float r=length(q);
    L=exp(-max(r-1.0,0.0)*3.5)*0.2+0.03;
    float ca=cos(0.35),sa=sin(0.35);
    vec2 e=vec2(q.x*ca+q.y*sa,(-q.x*sa+q.y*ca)/0.26);
    float rr=length(e);
    float ring=step(1.35,rr)*step(rr,2.05)*(0.4+0.28*sin(rr*40.0))*(0.8+0.2*noise(vec2(atan(e.y,e.x)*6.0+tm*0.5,rr*8.0)));
    if(r<1.0){
      float z=sqrt(1.0-r*r);
      vec3 n=vec3(q.x,q.y,z);
      float diff=max(dot(n,normalize(vec3(-0.6,-0.45,0.55))),0.0);
      float lon=atan(n.x,z)+tm*0.12;
      float lat=asin(clamp(n.y,-1.0,1.0));
      float tex=fbm(vec2(lon*1.3+u_seed,lat*5.0));
      float bands=0.6+0.4*sin(lat*9.0+tex*3.0);
      L=diff*(0.3+0.7*bands*(0.6+0.4*tex))+0.03;
      if(e.y>0.0 && ring>0.0) L=ring;
      stars=0.0;
    }else if(ring>0.0){
      L=ring;
      stars=0.0;
    }
  }else if(u_mode<2.5){
    vec2 q=p-vec2(0.68*aspect,0.30);
    float ca=cos(-0.4),sa=sin(-0.4);
    q=vec2(q.x*ca-q.y*sa,q.x*sa+q.y*ca);
    q.y/=0.5;
    float r=length(q);
    float a=atan(q.y,q.x);
    float arms=pow(0.5+0.5*cos(2.0*a-7.0*log(r+0.03)+tm*0.25),2.0);
    float dust=fbm(q*7.0+u_seed);
    float disc=arms*exp(-r*2.4);
    L=disc*(0.45+0.9*dust)*1.3+exp(-r*11.0)*1.2+0.03;
    hot=step(0.985,hash(cell+u_seed*5.0))*step(0.28,disc);
  }else if(u_mode<3.5){
    for(int i=0;i<6;i++){
      float fi=float(i);
      vec2 pos=vec2(hash(vec2(fi,u_seed))*aspect,hash(vec2(fi+3.7,u_seed))*0.55);
      float d=distance(p,pos);
      float ring=pow(0.5+0.5*cos(d*38.0-tm*(1.2+0.3*fi)-fi*1.7),6.0);
      L+=ring*exp(-d*3.0)*0.7;
      hot=max(hot,step(d*grid.y,1.2));
    }
    L+=0.03;
  }else if(u_mode<4.5){
    float h=fbm(vec2(p.x*1.1+u_seed+tm*0.02,t*2.0+u_seed*1.3-tm*0.015));
    float v=h*10.0;
    float f=fract(v);
    float line=1.0-smoothstep(0.0,0.09,min(f,1.0-f));
    L=floor(v)/10.0*0.55+line*0.4;
    stars=0.0;
  }else if(u_mode<5.5){
    vec2 d=cell-vec2(0.5,-0.25)*grid;
    float r=length(d);
    float a=atan(d.y,d.x)/6.2831853+0.5;
    float k=floor(r/2.0);
    float thin=step(fract(r/2.0),0.5);
    float h1=hash(vec2(k,u_seed)),h2=hash(vec2(k,u_seed+7.3)),h4=hash(vec2(k,u_seed+21.7));
    float n=floor(mix(3.0,9.0,h2));
    float s=fract((a-tm*0.012)*n+h1);
    float lf=0.07*n;
    float on=thin*step(0.4,h4);
    L=0.04+0.22*fbm(vec2(p.x*1.4+u_seed+tm*0.05,t*4.0))*(1.0-t)+smoothstep(1.0-lf,1.0,s)*mix(0.35,1.0,h1)*on;
    hot=step(1.0-1.5*n/(6.2831853*r),s)*on*step(0.6,h1);
    stars=0.0;
  }else if(u_mode<6.5){
    vec2 q=vec2(p.x+tm*0.015,t)*u_scale;
    float warp=fbm(vec2(q.x*3.2+u_seed,q.y*2.2+u_seed*2.0+tm*0.01));
    float arch=sin(q.x*5.0+warp*3.0)*0.07;
    float s=sin((q.y+arch)*36.0+warp*10.0);
    float tear=fbm(vec2(q.x*9.0+u_seed*3.0,q.y*24.0))-0.5;
    float fray=noise(vec2(q.x*44.0,q.y*70.0))-0.5;
    float gap=fbm(vec2(q.x*5.0+9.0,q.y*7.0))-0.5;
    s+=tear*3.2+fray*1.0-gap*3.4-0.1;
    L=mix(0.27,0.74,smoothstep(-0.03,0.03,s));
    stars=0.0;
  }else if(u_mode<7.5){
    vec2 q=vec2(p.x+tm*0.012,t)*u_scale;
    if(u_block>0.5){float bs=u_block*u_scale/grid.y;q=floor(q/bs)*bs;}
    vec2 w=vec2(fbm(q*4.0+u_seed),fbm(q*4.0+u_seed+17.0))-0.5;
    vec2 g=vec2(q.x*7.5,q.y*10.5)+w*1.8;
    float dn=(1.0+u_detail)/1.35;
    float a=noise(g+u_seed*1.3)+u_detail*noise(g*2.3+4.0);
    float b=noise(g*1.1+31.0+u_seed)+u_detail*noise(g*2.1+11.0);
    float c=noise(g*0.9+67.0+u_seed)+u_detail*noise(g*2.5+23.0);
    float k=u_k0;
    if(a>0.80*dn) k=u_k1;
    if(b>0.80*dn) k=u_k2;
    if(c>u_cthr*dn) k=u_k3;
    L=(k+0.1)/4.6;
    stars=0.0;
  }else{
    vec2 q=vec2(p.x,t)*u_scale*13.0;
    q+=(vec2(noise(q*0.9+u_seed),noise(q*0.9+u_seed+19.0))-0.5)*0.55;
    vec2 g=vec2(q.x-q.y*0.57735,q.y*1.1547);
    vec2 i=floor(g);
    vec2 f=fract(g);
    float up=step(1.0,f.x+f.y);
    vec2 va=i+vec2(up,up);
    vec2 vb=i+vec2(1.0,0.0);
    vec2 vc=i+vec2(0.0,1.0);
    float ha=0.5+0.5*sin(tm*(0.5+hash(va+u_seed))+hash(va*1.3+u_seed)*6.2831853);
    float hb=0.5+0.5*sin(tm*(0.5+hash(vb+u_seed))+hash(vb*1.3+u_seed)*6.2831853);
    float hc=0.5+0.5*sin(tm*(0.5+hash(vc+u_seed))+hash(vc*1.3+u_seed)*6.2831853);
    vec2 gg=mix(vec2(hb-ha,hc-ha),vec2(ha-hc,ha-hb),up);
    vec3 n=normalize(vec3(-gg.x,-(1.1547*gg.y-0.57735*gg.x),0.55));
    float la=tm*0.15+0.9;
    vec3 l=normalize(vec3(cos(la)*0.7,sin(la)*0.7-0.35,0.6));
    float d=max(dot(n,l),0.0);
    float env=0.5+0.5*sin(n.x*5.0+n.y*3.0+tm*0.2);
    L=0.1+0.55*pow(d,1.6)+0.38*pow(env,3.0);
    stars=0.0;
  }
  float fade=1.0-u_fade*smoothstep(0.25,0.95,t);
  L*=fade;
  float v=clamp(L,0.0,0.999)*4.6;
  float lv=floor(v);
  float f=smoothstep(0.2,0.8,fract(v));
  lv+=step(b8(cell)+0.02,f);
  vec3 col=u_bg;
  col=mix(col,u_deep,step(0.5,lv));
  col=mix(col,u_mid,step(1.5,lv));
  col=mix(col,u_light,step(2.5,lv));
  col=mix(col,u_bright,step(3.5,lv));
  float sh=hash(cell+u_seed*7.0);
  if(stars>0.5 && sh>0.9975 && lv<1.5 && t<0.75){
    float b=hash(cell*1.7+3.0);
    col=mix(u_light,u_star,b*(0.6+0.4*sin(tm*(1.2+3.0*b)+b*40.0)))*fade;
  }
  if(hot>0.5) col=mix(col,u_star,fade);
  gl_FragColor=vec4(col,1.0);
}
`;
