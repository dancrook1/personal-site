"use client";

import { useEffect, useRef } from "react";

import type { Camo, Hex } from "@/lib/camos";
import { cn } from "@/lib/utils";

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
  className?: string;
};

type Shader = "dither" | "gold";
const shaderFor = (camo: Camo): Shader => (camo.pattern === "gold" ? "gold" : "dither");
const shaderSource = { dither: ditherWarpShader, gold: goldWarpShader } as const satisfies Record<Shader, string>;

const vertexShader = `attribute vec2 a_pos;void main(){gl_Position=vec4(a_pos,0.0,1.0);}`;

function hexToRgb(hex: Hex): [number, number, number] {
  const n = Number.parseInt(hex.slice(1, 7), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

function compile(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) throw new Error("Could not create shader");
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    throw new Error(gl.getShaderInfoLog(shader) ?? "Shader compile failed");
  }
  return shader;
}

type DrawParams = Required<Omit<DitherCamoProps, "className" | "warp">>;

/** Compiles `shader` into `gl` and returns a function that draws one frame of a camo that uses it. */
function createRenderer(gl: WebGLRenderingContext, shader: Shader) {
  const program = gl.createProgram();
  gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, vertexShader));
  gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, shaderSource[shader]));
  gl.linkProgram(program);
  gl.useProgram(program);

  // One triangle that covers the viewport.
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const aPos = gl.getAttribLocation(program, "a_pos");
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

  const at = (name: string) => gl.getUniformLocation(program, name);
  const float = (name: string, value: number) => gl.uniform1f(at(name), value);
  const color = (name: string, hex: Hex) => gl.uniform3fv(at(name), hexToRgb(hex));

  // WebGL starts uniforms at 0, not at the shader's @default, so every control gets set.
  return (
    { camo, cell, zoom, fade, speed }: DrawParams,
    width: number,
    height: number,
    seconds: number,
    warp?: WarpFrame,
  ) => {
    const dpr = window.devicePixelRatio || 1;
    gl.viewport(0, 0, width, height);
    gl.uniform2f(at("u_resolution"), width, height);
    float("u_cell", cell * dpr);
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
      float("u_size", camo.scale * zoom * dpr);
      float("u_relief", 0.2);
      float("u_bands", 1.1);
      float("u_sweep", 1.5);
      float("u_brush", 0.08);
      float("u_dither", 0);
      float("u_panels", 0);
      float("u_panel", 120 * dpr);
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

/** Renders a camo with the design's shader for it (dither-lab, or gold-camo for Gold) into a canvas that fills its parent. */
export function DitherCamo({
  camo,
  cell = 3,
  zoom = 1,
  fade = 1,
  speed = 1,
  warp,
  className,
}: DitherCamoProps) {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const params = { camo, cell, zoom, fade, speed };
    // Each run owns its canvas, so a cleanup never leaves a used canvas for the next run.
    const canvas = document.createElement("canvas");
    canvas.className = "block size-full";
    host.append(canvas);

    // Render at device resolution so cells stay crisp on high-DPI screens.
    const fit = () => {
      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.round(canvas.clientWidth * dpr);
      canvas.height = Math.round(canvas.clientHeight * dpr);
    };

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const hover = reducedMotion ? undefined : warp;
    let mix = 0;

    if (speed === 0 || reducedMotion) {
      const ctx = canvas.getContext("2d");
      // The clock only runs while hovered, scaled by the ease, so the frame left behind
      // when the warp settles is the same still frame the next hover starts from.
      let clock = performance.now() / 1000;
      let frame = 0;
      let last = 0;

      const paint = () => {
        const renderer = sharedRenderer(shaderFor(camo));
        if (!ctx || !renderer || canvas.width === 0 || canvas.height === 0) return;
        // Resizing clears the context, so only do it when another swatch used a different size.
        if (renderer.canvas.width !== canvas.width) renderer.canvas.width = canvas.width;
        if (renderer.canvas.height !== canvas.height) renderer.canvas.height = canvas.height;
        renderer.draw(
          { ...params, speed: hover?.drift ?? speed },
          canvas.width,
          canvas.height,
          clock,
          hover && tracker && warpFrame(hover, mix, tracker.pointer),
        );
        ctx.drawImage(renderer.canvas, 0, 0);
      };

      const tick = (ms: number) => {
        if (!hover || !tracker) return;
        const dt = Math.min(0.1, Math.max(0, ms - last) / 1000);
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

      const resizeObserver = new ResizeObserver(() => {
        fit();
        paint();
      });
      resizeObserver.observe(canvas);
      return () => {
        cancelAnimationFrame(frame);
        tracker?.stop();
        resizeObserver.disconnect();
        canvas.remove();
      };
    }

    const gl = canvas.getContext("webgl", { antialias: false });
    if (!gl) return () => canvas.remove();
    const draw = createRenderer(gl, shaderFor(camo));
    const tracker = hover && trackPointer(canvas, () => {});
    const render = (seconds: number) =>
      draw(params, canvas.width, canvas.height, seconds, hover && tracker && warpFrame(hover, mix, tracker.pointer));

    const resizeObserver = new ResizeObserver(() => {
      fit();
      render(performance.now() / 1000);
    });
    resizeObserver.observe(canvas);

    // Animate only while the canvas is on screen.
    let frame = 0;
    let last = performance.now();
    const tick = (ms: number) => {
      if (hover && tracker) mix = easeMix(mix, tracker.pointer, Math.min(0.1, Math.max(0, ms - last) / 1000), hover.ease);
      last = ms;
      render(ms / 1000);
      frame = requestAnimationFrame(tick);
    };
    const visibility = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      if (entry?.isIntersecting) frame = requestAnimationFrame(tick);
    });
    visibility.observe(canvas);

    return () => {
      cancelAnimationFrame(frame);
      visibility.disconnect();
      resizeObserver.disconnect();
      tracker?.stop();
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      canvas.remove();
    };
  }, [camo, cell, zoom, fade, speed, warp]);

  return <div ref={hostRef} aria-hidden className={cn("size-full", className)} />;
}
