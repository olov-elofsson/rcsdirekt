import { useEffect, useRef } from "react";

// A grid of small pixels behind the Marin hero, from wigo.se's look (owner's choice, December 2026):
// they twinkle like stars, light up behind the pointer and are crossed by a comet now and then.
// Fills its parent, stops while out of view and stays still for reduced motion.
const SPACING = 28;
const BASE = [245, 245, 252]; // Dimma
const LIT = [76, 201, 240]; // Wigo's cyan

type Comet = { x: number; y: number; vx: number; vy: number };

export function PixelField() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    const box = canvas?.parentElement;
    if (!canvas || !ctx || !box) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let width = 0, height = 0, cols = 0, rows = 0, ox = 0, oy = 0;
    let energy = new Float32Array(0);
    let stars = new Float32Array(0);
    const comets: Comet[] = [];
    let nextComet = performance.now() + 2200;
    let last = performance.now();
    let raf = 0;
    let pointer: { x: number; y: number } | null = null;

    const draw = (now: number) => {
      ctx.clearRect(0, 0, width, height);
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const i = r * cols + c;
          const x = ox + c * SPACING, y = oy + r * SPACING;
          let light = energy[i]!;
          const star = stars[i]!;
          if (star) light = Math.max(light, 0.12 + 0.2 * (0.5 + 0.5 * Math.sin((now / 900) * (0.6 + star / 6) + star * 7)));
          if (pointer) {
            const d = Math.hypot(x - pointer.x, y - pointer.y);
            if (d < 170) light = Math.max(light, (1 - d / 170) ** 2 * 0.75);
          }
          const size = 2 + light * 5;
          const k = Math.min(1, light * 1.4);
          ctx.fillStyle = `rgba(${BASE[0]! + (LIT[0]! - BASE[0]!) * k},${BASE[1]! + (LIT[1]! - BASE[1]!) * k},${BASE[2]! + (LIT[2]! - BASE[2]!) * k},${0.07 + light * 0.8})`;
          ctx.fillRect(x - size / 2, y - size / 2, size, size);
        }
      }
      for (const comet of comets) {
        ctx.save();
        ctx.shadowColor = `rgb(${LIT.join(",")})`;
        ctx.shadowBlur = 22;
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(comet.x - 4, comet.y - 4, 8, 8);
        ctx.restore();
      }
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = box.clientWidth; height = box.clientHeight;
      canvas.width = width * dpr; canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cols = Math.ceil(width / SPACING) + 1; rows = Math.ceil(height / SPACING) + 1;
      ox = (width - (cols - 1) * SPACING) / 2; oy = (height - (rows - 1) * SPACING) / 2;
      energy = new Float32Array(cols * rows);
      stars = new Float32Array(cols * rows);
      for (let i = 0; i < stars.length; i++) if (Math.random() < 0.035) stars[i] = 1 + Math.random() * 6;
      if (reduced) draw(performance.now());
    };

    const light = (x: number, y: number, glow = 0) => {
      const c = Math.round((x - ox) / SPACING), r = Math.round((y - oy) / SPACING);
      const set = (cc: number, rr: number, v: number) => {
        if (cc >= 0 && cc < cols && rr >= 0 && rr < rows) energy[rr * cols + cc] = Math.max(energy[rr * cols + cc]!, v);
      };
      set(c, r, 1);
      if (glow) { set(c + 1, r, glow); set(c - 1, r, glow); set(c, r + 1, glow); set(c, r - 1, glow); }
    };

    const launchComet = () => {
      const fromLeft = Math.random() < 0.5;
      const angle = (fromLeft ? 0.35 : Math.PI - 0.35) + (Math.random() - 0.5) * 0.5;
      const speed = 0.32 + Math.random() * 0.25;
      comets.push({ x: fromLeft ? -20 : width + 20, y: Math.random() * height * 0.55 - 40, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed });
    };

    const loop = (now: number) => {
      const dt = Math.min(48, now - last);
      last = now;
      if (now > nextComet) {
        launchComet();
        nextComet = now + 4500 + Math.random() * 5500;
      }
      for (let n = comets.length - 1; n >= 0; n--) {
        const comet = comets[n]!;
        const steps = Math.max(1, Math.ceil((Math.hypot(comet.vx, comet.vy) * dt) / (SPACING / 2)));
        for (let s = 0; s < steps; s++) {
          comet.x += (comet.vx * dt) / steps;
          comet.y += (comet.vy * dt) / steps;
          light(comet.x, comet.y, 0.45);
        }
        if (comet.x < -60 || comet.x > width + 60 || comet.y > height + 60 || comet.y < -60) comets.splice(n, 1);
      }
      for (let i = 0; i < energy.length; i++) energy[i] = energy[i]! > 0.005 ? energy[i]! * 0.95 : 0;
      if (Math.random() < 0.2 && energy.length) energy[Math.floor(Math.random() * energy.length)] = 0.35 + Math.random() * 0.4;
      draw(now);
      raf = requestAnimationFrame(loop);
    };

    const move = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const next = { x: e.clientX - rect.left, y: e.clientY - rect.top };
      if (pointer) {
        // Fill in the trail between the last position and this one.
        const steps = Math.ceil(Math.hypot(next.x - pointer.x, next.y - pointer.y) / (SPACING / 2));
        for (let s = 1; s <= steps; s++) light(pointer.x + ((next.x - pointer.x) * s) / steps, pointer.y + ((next.y - pointer.y) * s) / steps);
      }
      pointer = next;
    };
    const leave = () => { pointer = null; };

    const sizes = new ResizeObserver(resize);
    sizes.observe(box);
    resize();
    if (reduced) return () => sizes.disconnect();

    // Only animate while the hero is on screen.
    const view = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(raf);
      if (entry?.isIntersecting) { last = performance.now(); raf = requestAnimationFrame(loop); }
    });
    view.observe(box);
    // The pointer is followed over the whole section, since the grid itself takes no pointer events.
    const area = box.parentElement ?? box;
    area.addEventListener("pointermove", move);
    area.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(raf);
      sizes.disconnect();
      view.disconnect();
      area.removeEventListener("pointermove", move);
      area.removeEventListener("pointerleave", leave);
    };
  }, []);

  return <canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0 size-full" />;
}
