"use client";

import { useEffect, useRef } from "react";

import type { Camo, Hex } from "@/lib/camos";
import { cn } from "@/lib/utils";

import { ditherLabShader } from "./dither-lab-shader";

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
  className?: string;
};

const shaderMode = { tiger: 6, blob: 7 } as const satisfies Record<Camo["pattern"], number>;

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

type DrawParams = Required<Omit<DitherCamoProps, "className">>;

/** Compiles the shader into `gl` and returns a function that draws one frame. */
function createRenderer(gl: WebGLRenderingContext) {
  const program = gl.createProgram();
  gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, vertexShader));
  gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, ditherLabShader));
  gl.linkProgram(program);
  gl.useProgram(program);

  // One triangle that covers the viewport.
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const aPos = gl.getAttribLocation(program, "a_pos");
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

  const at = (name: string) => gl.getUniformLocation(program, name);

  return ({ camo, cell, zoom, fade, speed }: DrawParams, width: number, height: number, seconds: number) => {
    const dpr = window.devicePixelRatio || 1;
    gl.viewport(0, 0, width, height);
    gl.uniform2f(at("u_resolution"), width, height);
    gl.uniform1f(at("u_cell"), cell * dpr);
    gl.uniform1f(at("u_time"), seconds);
    gl.uniform1f(at("u_mode"), shaderMode[camo.pattern]);
    gl.uniform1f(at("u_seed"), camo.seed);
    gl.uniform1f(at("u_scale"), camo.scale * zoom);
    gl.uniform1f(at("u_fade"), fade);
    gl.uniform1f(at("u_speed"), speed);
    for (const [key, hex] of Object.entries(camo.palette)) {
      gl.uniform3fv(at(`u_${key}`), hexToRgb(hex));
    }
    // WebGL starts uniforms at 0, not at the shader's @default, so blob camos set every control.
    if (camo.pattern === "blob") {
      const { detail, block, darkThreshold, levels } = camo.blob;
      gl.uniform1f(at("u_detail"), detail);
      gl.uniform1f(at("u_block"), block);
      gl.uniform1f(at("u_cthr"), darkThreshold);
      levels.forEach((level, i) => gl.uniform1f(at(`u_k${i}`), level));
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}

// Browsers cap live WebGL contexts at about 16 and drop the oldest past that.
// Still swatches all render through this one offscreen context and copy the
// frame onto a plain 2D canvas, so only animated camos hold a context of their own.
let shared: { canvas: HTMLCanvasElement; gl: WebGLRenderingContext; draw: ReturnType<typeof createRenderer> } | null = null;

function sharedRenderer() {
  if (!shared || shared.gl.isContextLost()) {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl", { antialias: false });
    if (!gl) return null;
    shared = { canvas, gl, draw: createRenderer(gl) };
  }
  return shared;
}

/** Renders the design's dither-lab shader into a canvas that fills its parent. */
export function DitherCamo({
  camo,
  cell = 3,
  zoom = 1,
  fade = 1,
  speed = 1,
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
    if (speed === 0 || reducedMotion) {
      const ctx = canvas.getContext("2d");
      const paint = () => {
        const renderer = sharedRenderer();
        fit();
        if (!ctx || !renderer || canvas.width === 0 || canvas.height === 0) return;
        renderer.canvas.width = canvas.width;
        renderer.canvas.height = canvas.height;
        renderer.draw(params, canvas.width, canvas.height, performance.now() / 1000);
        ctx.drawImage(renderer.canvas, 0, 0);
      };
      const resizeObserver = new ResizeObserver(paint);
      resizeObserver.observe(canvas);
      return () => {
        resizeObserver.disconnect();
        canvas.remove();
      };
    }

    const gl = canvas.getContext("webgl", { antialias: false });
    if (!gl) return () => canvas.remove();
    const draw = createRenderer(gl);
    const render = (seconds: number) => draw(params, canvas.width, canvas.height, seconds);

    const resizeObserver = new ResizeObserver(() => {
      fit();
      render(performance.now() / 1000);
    });
    resizeObserver.observe(canvas);

    // Animate only while the canvas is on screen.
    let frame = 0;
    const tick = (ms: number) => {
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
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      canvas.remove();
    };
  }, [camo, cell, zoom, fade, speed]);

  return <div ref={hostRef} aria-hidden className={cn("size-full", className)} />;
}
