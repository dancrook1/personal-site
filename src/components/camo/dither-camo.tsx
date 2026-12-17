"use client";

import { useEffect, useRef, type RefObject } from "react";

import type { Camo, Hex } from "@/lib/camos";

import { ditherWarpShader, goldWarpShader, type HoverWarp, type WarpFrame } from "./warp";

type DitherCamoProps = {
  camo: Camo;
  /** Dither cell size in CSS pixels. */
  cell?: number;
  /** Multiplies the camo's own scale. Lower values zoom in. */
  zoom?: number;
  /** 1 fades the pattern into the ground colour towards the bottom. */
  fade?: number;
  /** Drift speed. 0 renders a still frame. */
  speed?: number;
  /** Warps the camo while the cursor is over it. Still camos animate only while it settles. */
  warp?: HoverWarp;
};

type DrawParams = Required<Omit<DitherCamoProps, "warp">>;
type ParamsRef = RefObject<DrawParams>;

type Shader = "dither" | "gold";
const shaderFor = (camo: Camo): Shader => (camo.pattern === "gold" ? "gold" : "dither");
const shaderSource = { dither: ditherWarpShader, gold: goldWarpShader } as const satisfies Record<Shader, string>;

const vertexShader = `attribute vec2 a_pos;void main(){gl_Position=vec4(a_pos,0.0,1.0);}`;

/**
 * Canvas pixels per CSS pixel. The dither shader's output only changes once per cell, so it renders
 * one pixel per cell and the browser scales that up. Gold is a smooth sheen, so it renders every device pixel.
 */
function densityFor(shader: Shader, cell: number) {
  return shader === "dither" ? 1 / cell : window.devicePixelRatio || 1;
}

function hexToRgb(hex: Hex): [number, number, number] {
  const n = Number.parseInt(hex.slice(1, 7), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

function attachShader(gl: WebGLRenderingContext, program: WebGLProgram, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) throw new Error("Could not create shader");
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  gl.attachShader(program, shader);
}

/**
 * Starts compiling `shader` into `gl` and returns a function that draws one frame of a camo that uses it.
 * The function returns false, and draws nothing, until the compile has finished.
 */
function createRenderer(gl: WebGLRenderingContext, shader: Shader) {
  // Where the browser has this, the compile runs off the main thread. Reading the link status
  // before it finishes would block on it, so wait for COMPLETION_STATUS first.
  const parallel = gl.getExtension("KHR_parallel_shader_compile");
  const program = gl.createProgram();
  attachShader(gl, program, gl.VERTEX_SHADER, vertexShader);
  attachShader(gl, program, gl.FRAGMENT_SHADER, shaderSource[shader]);
  gl.linkProgram(program);
  let linked = false;

  const link = () => {
    if (parallel && !gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)) return false;
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      const logs = (gl.getAttachedShaders(program) ?? []).map((attached) => gl.getShaderInfoLog(attached));
      throw new Error([gl.getProgramInfoLog(program), ...logs].filter(Boolean).join("\n") || "Shader link failed");
    }
    gl.useProgram(program);
    // One triangle that covers the viewport.
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const aPos = gl.getAttribLocation(program, "a_pos");
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
    return (linked = true);
  };

  // Looked up once each. A frame sets about 25 of these.
  const locations = new Map<string, WebGLUniformLocation | null>();
  const at = (name: string) => {
    if (!locations.has(name)) locations.set(name, gl.getUniformLocation(program, name));
    return locations.get(name) ?? null;
  };
  const float = (name: string, value: number) => gl.uniform1f(at(name), value);
  const color = (name: string, hex: Hex) => gl.uniform3fv(at(name), hexToRgb(hex));

  // WebGL starts uniforms at 0, not at the shader's @default, so every control gets set.
  // `density` is canvas pixels per CSS pixel, which turns the CSS sizes into the shader's pixels.
  return (
    { camo, cell, zoom, fade, speed }: DrawParams,
    width: number,
    height: number,
    density: number,
    seconds: number,
    warp?: WarpFrame,
  ): boolean => {
    if (gl.isContextLost() || (!linked && !link())) return false;
    gl.viewport(0, 0, width, height);
    gl.uniform2f(at("u_resolution"), width, height);
    float("u_cell", cell * density);
    float("u_time", seconds);
    float("u_seed", camo.seed);
    float("u_fade", fade);
    float("u_speed", speed);
    color("u_bg", camo.palette.bg);
    float("u_warp", warp?.amount ?? 0);
    if (warp) {
      float("u_wscale", warp.scale);
      float("u_wspeed", warp.speed);
      float("u_wfocus", warp.focus);
      float("u_wradius", warp.radius);
      gl.uniform2f(at("u_mouse"), warp.mouse[0], warp.mouse[1]);
    }

    if (camo.pattern === "gold") {
      // Header Experiment 20 Gold (fi1XN): a smooth sheen with little relief and no plate seams.
      float("u_size", camo.scale * zoom * density);
      float("u_relief", 0.2);
      float("u_bands", 1.1);
      float("u_sweep", 1.5);
      float("u_brush", 0.08);
      float("u_dither", 0);
      float("u_panels", 0);
      float("u_panel", 120 * density);
      color("u_shadow", camo.palette.deep);
      color("u_deep", camo.palette.mid);
      color("u_gold", camo.palette.light);
      color("u_shine", camo.palette.bright);
    } else {
      float("u_mode", camo.pattern === "tiger" ? 6 : 7);
      float("u_scale", camo.scale * zoom);
      for (const key of ["deep", "mid", "light", "bright"] as const) color(`u_${key}`, camo.palette[key]);
      if (camo.pattern === "blob") {
        const { detail, block, darkThreshold, levels } = camo.blob;
        float("u_detail", detail);
        float("u_block", block);
        float("u_cthr", darkThreshold);
        levels.forEach((level, i) => float(`u_k${i}`, level));
      }
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    return true;
  };
}

// Browsers cap live WebGL contexts at about 16 and drop the oldest past that.
// Still swatches render through one offscreen context per shader and copy the
// frame onto a plain 2D canvas, so only animated camos hold a context of their own.
type SharedRenderer = { canvas: HTMLCanvasElement; gl: WebGLRenderingContext; draw: ReturnType<typeof createRenderer> };
const shared: Partial<Record<Shader, SharedRenderer>> = {};

function sharedRenderer(shader: Shader) {
  const existing = shared[shader];
  if (existing && !existing.gl.isContextLost()) return existing;
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl", { antialias: false });
  if (!gl) return null;
  return (shared[shader] = { canvas, gl, draw: createRenderer(gl, shader) });
}

type Pointer = { inside: boolean; mouse: [number, number] };

/**
 * Tracks the cursor against `canvas` from the window, so camos behind other content
 * (the header) still see it. `mouse` is in canvas heights from the top left.
 */
function trackPointer(canvas: HTMLCanvasElement, onEnter: () => void) {
  const pointer: Pointer = { inside: false, mouse: [0, 0] };
  const onMove = (event: PointerEvent) => {
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const inside = x >= 0 && y >= 0 && x <= rect.width && y <= rect.height;
    pointer.mouse = [x / rect.height, y / rect.height];
    if (inside && !pointer.inside) onEnter();
    pointer.inside = inside;
  };
  // A null relatedTarget means the cursor left the window.
  const onOut = (event: PointerEvent) => {
    if (!event.relatedTarget) pointer.inside = false;
  };
  window.addEventListener("pointermove", onMove, { passive: true });
  window.addEventListener("pointerdown", onMove, { passive: true });
  document.addEventListener("pointerout", onOut);
  const stop = () => {
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerdown", onMove);
    document.removeEventListener("pointerout", onOut);
  };
  return { pointer, stop };
}

/** Moves the hover mix towards the cursor's state. Exponential, so the ramp takes the same time at any frame rate. */
function easeMix(mix: number, pointer: Pointer, dt: number, ease: number) {
  const k = ease <= 0 ? 1 : 1 - Math.exp((-dt * 3000) / ease);
  const next = mix + ((pointer.inside ? 1 : 0) - mix) * k;
  return !pointer.inside && next < 0.002 ? 0 : next;
}

const warpFrame = (warp: HoverWarp, mix: number, pointer: Pointer): WarpFrame => ({
  ...warp,
  amount: warp.amount * mix,
  mouse: pointer.mouse,
});

/**
 * False once the params hold a camo for the other shader. That surface is on its way out, waiting for its
 * replacement to compile, so it keeps its last frame rather than draw the new camo with the wrong program.
 */
const drawsWith = (shader: Shader, params: ParamsRef) => shaderFor(params.current.camo) === shader;

/** Seconds since the last frame, capped so a backgrounded tab does not jump on return. */
const frameDelta = (ms: number, last: number) => Math.min(0.1, Math.max(0, ms - last) / 1000);

/**
 * A canvas in a DitherCamo. It paints the latest params on demand and removes itself on dispose.
 * `drawn` turns true, and `onFirstDraw` runs, once a frame has reached the screen.
 */
type Surface = { repaint: () => void; dispose: () => void; readonly drawn: boolean };

/** Adds a canvas to `host` that covers it in whole cells and follows its size. `onResize` runs after each fit. */
function mountCanvas(host: HTMLElement, shader: Shader, params: ParamsRef, onResize: () => void) {
  const canvas = document.createElement("canvas");
  canvas.className = "block";
  if (shader === "dither") canvas.style.imageRendering = "pixelated";
  host.append(canvas);

  const resizeObserver = new ResizeObserver(() => {
    const density = densityFor(shader, params.current.cell);
    // Rounding up keeps every cell the same size on screen. The host clips the overhang.
    const width = Math.ceil(host.clientWidth * density);
    const height = Math.ceil(host.clientHeight * density);
    // Setting a size clears the canvas, even when it matches.
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
    canvas.style.width = `${width / density}px`;
    canvas.style.height = `${height / density}px`;
    onResize();
  });
  resizeObserver.observe(host);

  const unmount = () => {
    resizeObserver.disconnect();
    canvas.remove();
  };
  return { canvas, unmount };
}

/**
 * A still frame, drawn through the shared renderer. The clock only runs while hovered, scaled by the
 * ease, so the frame left behind when the warp settles is the same one the next hover starts from.
 */
function stillSurface(
  host: HTMLElement,
  shader: Shader,
  params: ParamsRef,
  onFirstDraw: () => void,
  hover?: HoverWarp,
): Surface {
  let drawn = false;
  let clock = performance.now() / 1000;
  let mix = 0;
  let frame = 0;
  let last = 0;
  // A paint waiting on the shader compile.
  let retry = 0;

  const paint = () => {
    cancelAnimationFrame(retry);
    const renderer = sharedRenderer(shader);
    const { width, height } = canvas;
    if (!ctx || !renderer || width === 0 || height === 0 || !drawsWith(shader, params)) return;
    // Grow only. Resizing reallocates the canvas, and swatches of every size take turns on it.
    if (renderer.canvas.width < width) renderer.canvas.width = width;
    if (renderer.canvas.height < height) renderer.canvas.height = height;
    const rendered = renderer.draw(
      { ...params.current, speed: hover?.drift ?? params.current.speed },
      width,
      height,
      densityFor(shader, params.current.cell),
      clock,
      hover && tracker && warpFrame(hover, mix, tracker.pointer),
    );
    if (!rendered) {
      retry = requestAnimationFrame(paint);
      return;
    }
    // WebGL draws from the bottom left, so the frame sits at the bottom of the shared canvas.
    ctx.drawImage(renderer.canvas, 0, renderer.canvas.height - height, width, height, 0, 0, width, height);
    if (!drawn) {
      drawn = true;
      onFirstDraw();
    }
  };

  const { canvas, unmount } = mountCanvas(host, shader, params, paint);
  const ctx = canvas.getContext("2d");

  const tick = (ms: number) => {
    if (!hover || !tracker) return;
    const dt = frameDelta(ms, last);
    last = ms;
    mix = easeMix(mix, tracker.pointer, dt, hover.ease);
    clock += dt * mix;
    paint();
    frame = mix > 0 ? requestAnimationFrame(tick) : 0;
  };

  const tracker = hover
    ? trackPointer(canvas, () => {
        if (frame) return;
        last = performance.now();
        frame = requestAnimationFrame(tick);
      })
    : undefined;

  return {
    repaint: paint,
    get drawn() {
      return drawn;
    },
    dispose: () => {
      cancelAnimationFrame(frame);
      cancelAnimationFrame(retry);
      tracker?.stop();
      unmount();
    },
  };
}

/** A drifting camo with a WebGL context of its own. It only draws while it is on screen. */
function animatedSurface(
  host: HTMLElement,
  shader: Shader,
  params: ParamsRef,
  onFirstDraw: () => void,
  hover?: HoverWarp,
): Surface {
  let drawn = false;
  let mix = 0;
  let frame = 0;
  let last = performance.now();

  const render = (seconds: number) => {
    if (!draw || !drawsWith(shader, params)) return;
    const { width, height } = canvas;
    const warp = hover && tracker && warpFrame(hover, mix, tracker.pointer);
    if (draw(params.current, width, height, densityFor(shader, params.current.cell), seconds, warp) && !drawn) {
      drawn = true;
      onFirstDraw();
    }
  };
  const repaint = () => render(performance.now() / 1000);

  const { canvas, unmount } = mountCanvas(host, shader, params, repaint);
  const gl = canvas.getContext("webgl", { antialias: false });
  const draw = gl && createRenderer(gl, shader);
  const tracker = hover && trackPointer(canvas, () => {});

  const tick = (ms: number) => {
    if (hover && tracker) mix = easeMix(mix, tracker.pointer, frameDelta(ms, last), hover.ease);
    last = ms;
    render(ms / 1000);
    frame = requestAnimationFrame(tick);
  };
  const visibility = new IntersectionObserver(([entry]) => {
    cancelAnimationFrame(frame);
    if (entry?.isIntersecting) frame = requestAnimationFrame(tick);
  });
  visibility.observe(canvas);

  return {
    repaint,
    get drawn() {
      return drawn;
    },
    dispose: () => {
      cancelAnimationFrame(frame);
      visibility.disconnect();
      tracker?.stop();
      gl?.getExtension("WEBGL_lose_context")?.loseContext();
      unmount();
    },
  };
}

/** Renders a camo with the design's shader for it (dither-lab, or gold-camo for Gold) into a canvas that fills its parent. */
export function DitherCamo({ camo, cell = 3, zoom = 1, fade = 1, speed = 1, warp }: DitherCamoProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  // The canvas reads its params from here on every paint, so a new camo repaints it rather than
  // rebuilding it. Hydration swaps the server's camo for the visit's one, so that happens on every load.
  const paramsRef = useRef<DrawParams>({ camo, cell, zoom, fade, speed });
  const surfaceRef = useRef<Surface>(null);
  // The surface on screen while its replacement compiles, so a new shader never flashes the page through.
  const outgoingRef = useRef<Surface>(null);
  const shader = shaderFor(camo);
  const animated = speed > 0;

  useEffect(() => {
    paramsRef.current = { camo, cell, zoom, fade, speed };
    surfaceRef.current?.repaint();
  }, [camo, cell, zoom, fade, speed]);

  // `cell` sets the canvas resolution, so a new one rebuilds rather than repaints.
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    // A frame late, so compiling the shader stays out of hydration's long task.
    const start = requestAnimationFrame(() => {
      const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const hover = reducedMotion ? undefined : warp;
      const retireOutgoing = () => {
        outgoingRef.current?.dispose();
        outgoingRef.current = null;
      };
      surfaceRef.current =
        animated && !reducedMotion
          ? animatedSurface(host, shader, paramsRef, retireOutgoing, hover)
          : stillSurface(host, shader, paramsRef, retireOutgoing, hover);
    });
    return () => {
      cancelAnimationFrame(start);
      const surface = surfaceRef.current;
      surfaceRef.current = null;
      if (!surface) return;
      if (!surface.drawn) {
        surface.dispose();
        return;
      }
      // Stays up until the next surface draws. Its canvas sits first in the host, so the new one waits below it, clipped.
      outgoingRef.current?.dispose();
      outgoingRef.current = surface;
    };
  }, [shader, animated, cell, warp]);

  // Declared after the effect above, so on unmount this cleanup runs after it and takes the surface it handed over.
  useEffect(() => () => outgoingRef.current?.dispose(), []);

  return <div ref={hostRef} aria-hidden className="size-full overflow-hidden" />;
}
