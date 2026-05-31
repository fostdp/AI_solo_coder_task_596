import { useEffect, useRef, useCallback } from 'react';
import { useSimulationStore } from '../store/useSimulationStore';

const CANVAS_WIDTH = 400;
const CANVAS_HEIGHT = 600;

export default function SimulationCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(0);

  const particles = useSimulationStore((state) => state.particles);
  const crystals = useSimulationStore((state) => state.crystals);
  const bacteriaCells = useSimulationStore((state) => state.bacteriaCells);
  const isRunning = useSimulationStore((state) => state.isRunning);
  const isPaused = useSimulationStore((state) => state.isPaused);
  const step = useSimulationStore((state) => state.step);

  const render = useCallback((ctx: CanvasRenderingContext2D) => {
    ctx.fillStyle = '#0a1929';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    ctx.strokeStyle = '#1e3a5f';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, CANVAS_WIDTH - 4, CANVAS_HEIGHT - 4);

    const gradient = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
    gradient.addColorStop(0, 'rgba(62, 142, 65, 0.1)');
    gradient.addColorStop(1, 'rgba(62, 142, 65, 0.02)');
    ctx.fillStyle = gradient;
    ctx.fillRect(10, 10, CANVAS_WIDTH - 20, CANVAS_HEIGHT - 20);

    crystals.forEach((crystal) => {
      if (crystal.size > 0) {
        ctx.beginPath();
        ctx.fillStyle = `rgba(245, 245, 245, ${Math.min(crystal.size / crystal.maxSize, 0.9)})`;
        ctx.shadowColor = '#ffffff';
        ctx.shadowBlur = 10;
        
        const sides = 6;
        for (let i = 0; i < sides; i++) {
          const angle = (i / sides) * Math.PI * 2;
          const x = crystal.x + Math.cos(angle) * crystal.size;
          const y = crystal.y + Math.sin(angle) * crystal.size;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.fill();
        ctx.shadowBlur = 0;
      }
    });

    crystals.forEach((crystal) => {
      if (crystal.connectedParticles.length >= 2 && crystal.size > 0) {
        const p1 = particles.find((p) => p.id === crystal.connectedParticles[0]);
        const p2 = particles.find((p) => p.id === crystal.connectedParticles[1]);
        if (p1 && p2) {
          const bridgeOpacity = Math.min(crystal.size / crystal.maxSize, 1);
          ctx.beginPath();
          ctx.strokeStyle = `rgba(255, 255, 255, ${bridgeOpacity * 0.6})`;
          ctx.lineWidth = 2 + crystal.size / 5;
          ctx.moveTo(p1.x, p1.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.stroke();
        }
      }
    });

    particles.forEach((particle) => {
      const gradient = ctx.createRadialGradient(
        particle.x - particle.radius / 3,
        particle.y - particle.radius / 3,
        0,
        particle.x,
        particle.y,
        particle.radius
      );
      gradient.addColorStop(0, '#f5deb3');
      gradient.addColorStop(0.5, particle.color);
      gradient.addColorStop(1, '#8b7355');

      ctx.beginPath();
      ctx.fillStyle = gradient;
      ctx.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
      ctx.lineWidth = 1;
      ctx.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2);
      ctx.stroke();
    });

    bacteriaCells.forEach((cell) => {
      if (cell.active) {
        ctx.beginPath();
        ctx.fillStyle = 'rgba(76, 175, 80)';
        ctx.shadowColor = '#4caf50';
        ctx.shadowBlur = 8;
        ctx.ellipse(cell.x, cell.y, cell.size * 2, cell.size, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      }
    });
  }, [particles, crystals, bacteriaCells]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const animate = (currentTime: number) => {
      if (isRunning && !isPaused) {
        const delta = currentTime - lastTimeRef.current;
        if (delta > 0) {
          step(delta);
        }
      }
      lastTimeRef.current = currentTime;
      
      render(ctx);
      animationRef.current = requestAnimationFrame(animate);
    };

    animationRef.current = requestAnimationFrame(animate);

    return () => {
      if (animationRef.current !== null) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [isRunning, isPaused, render, step]);

  return (
    <div className="relative">
      <canvas
        ref={canvasRef}
        width={CANVAS_WIDTH}
        height={CANVAS_HEIGHT}
        className="rounded-xl shadow-2xl border-2 border-slate-700"
      />
      <div className="absolute top-4 left-4 text-xs text-slate-400 font-mono">
        <div>砂土柱模拟</div>
      </div>
    </div>
  );
}
