"use client";

import React, { useEffect, useRef } from "react";

interface MagicalBackdropProps {
  burstKey?: number;
}

interface AmbientSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  pulseSpeed: number;
  phase: number;
  hue: string;
}

interface BurstParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  life: number;
  maxLife: number;
  color: string;
}

const SPARK_COLORS = ["#fff2cc", "#e7ca7a", "#c5a059", "#ffd700"];

export function MagicalBackdrop({ burstKey = 0 }: MagicalBackdropProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const burstTriggerRef = useRef<number>(burstKey);
  const spawnBurstRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (burstKey > burstTriggerRef.current) {
      burstTriggerRef.current = burstKey;
      spawnBurstRef.current?.();
    }
  }, [burstKey]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationId = 0;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const mouse = { x: width / 2, y: height / 2, active: false };

    const sparks: AmbientSpark[] = Array.from({ length: 75 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.28,
      vy: -(0.22 + Math.random() * 0.55),
      radius: 1 + Math.random() * 2.4,
      alpha: 0.25 + Math.random() * 0.65,
      pulseSpeed: 0.015 + Math.random() * 0.03,
      phase: Math.random() * Math.PI * 2,
      hue: SPARK_COLORS[Math.floor(Math.random() * SPARK_COLORS.length)],
    }));

    const bursts: BurstParticle[] = [];

    spawnBurstRef.current = () => {
      const cx = width / 2;
      const cy = height * 0.42;
      for (let i = 0; i < 55; i++) {
        const angle = (Math.PI * 2 * i) / 55 + (Math.random() - 0.5) * 0.2;
        const speed = 2.4 + Math.random() * 6.2;
        bursts.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 1.2,
          radius: 1.5 + Math.random() * 2.8,
          life: 0,
          maxLife: 45 + Math.random() * 35,
          color: SPARK_COLORS[Math.floor(Math.random() * SPARK_COLORS.length)],
        });
      }
    };

    const handleResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };

    const handlePointerMove = (e: PointerEvent) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      mouse.active = true;
    };

    window.addEventListener("resize", handleResize);
    window.addEventListener("pointermove", handlePointerMove);

    const render = () => {
      ctx.clearRect(0, 0, width, height);

      // Ambient rising golden motes
      for (const s of sparks) {
        s.phase += s.pulseSpeed;
        s.x += s.vx + Math.sin(s.phase) * 0.16;
        s.y += s.vy;

        if (mouse.active) {
          const dx = s.x - mouse.x;
          const dy = s.y - mouse.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 130 && dist > 1) {
            s.x += (dx / dist) * 0.65;
            s.y += (dy / dist) * 0.65;
          }
        }

        if (s.y < -12) {
          s.y = height + 12;
          s.x = Math.random() * width;
        }
        if (s.x < -12) s.x = width + 12;
        if (s.x > width + 12) s.x = -12;

        const twinkle = 0.55 + 0.45 * Math.sin(s.phase * 1.4);
        ctx.save();
        ctx.globalAlpha = s.alpha * twinkle;
        ctx.fillStyle = s.hue;
        ctx.shadowBlur = 12;
        ctx.shadowColor = "#e7ca7a";
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Wand-burst firework particles on winner reveal
      for (let i = bursts.length - 1; i >= 0; i--) {
        const b = bursts[i];
        b.life += 1;
        b.x += b.vx;
        b.y += b.vy;
        b.vx *= 0.965;
        b.vy = b.vy * 0.965 + 0.06;

        const progress = b.life / b.maxLife;
        if (progress >= 1) {
          bursts.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.globalAlpha = 1 - progress;
        ctx.fillStyle = b.color;
        ctx.shadowBlur = 16;
        ctx.shadowColor = "#ffd700";
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.radius * (1 - progress * 0.4), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      animationId = window.requestAnimationFrame(render);
    };

    animationId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(animationId);
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("pointermove", handlePointerMove);
    };
  }, []);

  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden">
      {/* Deep Void + Celestial Hogwarts Gradient */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse at 50% 18%, rgba(197, 160, 89, 0.16) 0%, rgba(14, 26, 64, 0.42) 38%, rgba(6, 7, 10, 0.98) 78%)",
        }}
      />

      {/* Rotating Sacred Arcane Astrolabe Rings */}
      <div className="absolute left-1/2 top-[42%] -translate-x-1/2 -translate-y-1/2 opacity-30">
        <div className="animate-spin-slow h-[520px] w-[520px] rounded-full border border-dashed border-ww-gold/35 sm:h-[680px] sm:w-[680px]" />
      </div>
      <div className="absolute left-1/2 top-[42%] -translate-x-1/2 -translate-y-1/2 opacity-20">
        <div className="animate-spin-slow-reverse h-[380px] w-[380px] rounded-full border border-ww-gold-bright/40 sm:h-[510px] sm:w-[510px]" />
      </div>

      {/* Aurora Sweep */}
      <div
        className="animate-aurora absolute -top-32 left-1/2 h-[440px] w-[920px] -translate-x-1/2 rounded-full blur-[140px]"
        style={{
          background:
            "radial-gradient(circle, rgba(231, 202, 122, 0.2) 0%, rgba(14, 26, 64, 0.3) 55%, transparent 75%)",
        }}
      />

      {/* Drifting Mist */}
      <div
        className="animate-mist absolute -bottom-24 left-[-10%] h-80 w-[120%] blur-[95px]"
        style={{
          background:
            "linear-gradient(90deg, transparent 0%, rgba(197, 160, 89, 0.09) 30%, rgba(14, 26, 64, 0.24) 60%, transparent 100%)",
        }}
      />

      {/* Interactive Particle & Spell-Burst Canvas */}
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />

      {/* Golden Shockwave Ring on Reveal */}
      {burstKey > 0 && (
        <div
          key={burstKey}
          className="animate-shockwave absolute left-1/2 top-[42%] h-44 w-44 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-ww-gold-bright/85 shadow-[0_0_70px_rgba(231,202,122,0.75)]"
        />
      )}
    </div>
  );
}
