import { ditherLabShader } from "./dither-lab-shader";
import { goldShader } from "./gold-shader";

/** A still camo that warps while the cursor is over it. Tuned in the lab at /lab/warp. */
export type HoverWarp = {
  /** Peak displacement, in tile heights. */
  amount: number;
  /** Noise frequency per tile height. Higher means tighter ripples. */
  scale: number;
  /** How fast the warp churns. */
  speed: number;
  /** 0 warps the whole tile, 1 only near the cursor. */
  focus: number;
  /** Size of the area round the cursor, in tile heights. */
  radius: number;
  /** Milliseconds to ease in and out. */
  ease: number;
  /** The pattern's own slide while hovered. */
  drift: number;
};

export const hoverWarp = {
  amount: 0.035,
  scale: 2.5,
  speed: 0.12,
  focus: 0.5,
  radius: 0.45,
  ease: 600,
  drift: 0,
} as const satisfies HoverWarp;

/** One frame's warp. `amount` already carries the ease. `mouse` is in tile heights from the top left. */
export type WarpFrame = Omit<HoverWarp, "ease" | "drift"> & { mouse: readonly [number, number] };

// The shaders are copied verbatim from personalsite.pen, so the warp is patched in here rather than
// edited into them. It moves the pattern's coordinates, so the dither cells stay on their grid.
// Every warp uniform starts at 0 in WebGL, which turns the warp off.
const warpBlock = /* glsl */ `
uniform float u_warp;
uniform float u_wscale;
uniform float u_wspeed;
uniform float u_wfocus;
uniform float u_wradius;
uniform vec2 u_mouse;
float wh(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*15731.743);}
float wn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);
  return mix(mix(wh(i),wh(i+vec2(1.0,0.0)),f.x),mix(wh(i+vec2(0.0,1.0)),wh(i+vec2(1.0,1.0)),f.x),f.y);}
float wfbm(vec2 p){float v=0.0,a=0.5;for(int i=0;i<3;i++){v+=a*wn(p);p*=2.07;a*=0.5;}return v;}
vec2 warpDisp(vec2 p){
  if(u_warp<=0.0) return vec2(0.0);
  float tw=u_time*u_wspeed;
  vec2 wq=p*u_wscale+u_seed*1.7;
  vec2 d=vec2(wfbm(wq+vec2(0.0,tw)),wfbm(wq+vec2(5.2,1.3)-vec2(tw*0.8,0.0)))-0.5;
  float r=distance(p,u_mouse)/max(u_wradius,0.001);
  return d*u_warp*mix(1.0,exp(-r*r),u_wfocus);
}
void main(){`;

function patch(source: string, anchor: string, insert: string) {
  if (!source.includes(anchor)) throw new Error(`Camo warp: shader anchor not found: ${anchor}`);
  return source.replace("void main(){", warpBlock).replace(anchor, `${anchor}${insert}`);
}

// In both, p space is x/height and y/height from the top left.
export const ditherWarpShader = patch(ditherLabShader, "vec2 p=vec2(uv.x*aspect,t);", "p+=warpDisp(p);t=p.y;");

export const goldWarpShader = patch(
  goldShader,
  "vec2 q=(cp-vec2(u_resolution.x*0.5,0.0))/u_size*vec2(0.7,1.25)+u_seed;",
  "q+=warpDisp(cp/u_resolution.y)*u_resolution.y/u_size*vec2(0.7,1.25);",
);
