// src/components/MandalaVisualizer.jsx
// Central animated mandala that reacts to both mic input and musical output

import { useRef, useEffect, useCallback } from 'react';
import { RAGAS } from '../hooks/useRagaEngine';

const TWO_PI = Math.PI * 2;

function hexToRgb(hex) {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result ? {
    r: parseInt(result[1], 16),
    g: parseInt(result[2], 16),
    b: parseInt(result[3], 16)
  } : { r: 201, g: 168, b: 76 };
}

export function MandalaVisualizer({
  isActive,
  frequencyData,
  db,
  activeRagaKey,
  melodyNoteIndex,
}) {
  const canvasRef = useRef(null);
  const rafRef = useRef(null);
  const rotationRef = useRef(0);
  const innerRotationRef = useRef(0);
  const breathePhaseRef = useRef(0);
  const lastTimeRef = useRef(0);

  const raga = RAGAS[activeRagaKey] || RAGAS.ahirBhairav;
  const ragaColor = hexToRgb(raga.color);

  const draw = useCallback((timestamp) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;
    const cx = W / 2;
    const cy = H / 2;

    const dt = Math.min((timestamp - lastTimeRef.current) / 1000, 0.05);
    lastTimeRef.current = timestamp;

    // Normalize dB to 0–1 intensity
    const rawIntensity = isActive ? Math.max(0, (db + 80) / 80) : 0.15;
    const intensity = Math.pow(rawIntensity, 0.7); // gamma correction

    // Update rotations
    const baseSpeed = 0.3 + intensity * 1.2;
    rotationRef.current += dt * baseSpeed;
    innerRotationRef.current -= dt * (baseSpeed * 0.6);
    breathePhaseRef.current += dt * (0.8 + intensity * 0.6);

    // ─── Clear ──────────────────────────────────────────────────────
    ctx.clearRect(0, 0, W, H);

    // ─── Background radial gradient ─────────────────────────────────
    const bgGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, W * 0.7);
    bgGrad.addColorStop(0, `rgba(${ragaColor.r * 0.3 | 0},${ragaColor.g * 0.2 | 0},${ragaColor.b * 0.1 | 0},0.4)`);
    bgGrad.addColorStop(1, 'rgba(5,7,20,0)');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // ─── Pulsing rings ───────────────────────────────────────────────
    const numRings = 5;
    for (let r = 0; r < numRings; r++) {
      const ringRadius = (60 + r * 35) + Math.sin(breathePhaseRef.current + r * 0.8) * (8 + intensity * 20);
      const alpha = (0.04 + intensity * 0.08) * (1 - r / numRings);
      ctx.beginPath();
      ctx.arc(cx, cy, ringRadius, 0, TWO_PI);
      ctx.strokeStyle = `rgba(${ragaColor.r},${ragaColor.g},${ragaColor.b},${alpha})`;
      ctx.lineWidth = 1 + intensity * 2;
      ctx.stroke();
    }

    // ─── Frequency bars (inner circle petals) ────────────────────────
    const numBars = 64;
    const innerR = 70 + intensity * 20;
    const outerRBase = 130 + intensity * 60;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rotationRef.current);

    for (let i = 0; i < numBars; i++) {
      const angle = (i / numBars) * TWO_PI;
      const freqIdx = Math.floor((i / numBars) * (frequencyData.length || 128));
      const freqVal = frequencyData[freqIdx] ?? -80;
      const normalized = Math.max(0, (freqVal + 80) / 80);
      const barLen = normalized * (outerRBase - innerR) + 5;

      const hue = (i / numBars) * 60 + (activeRagaKey === 'yaman' ? 40 : activeRagaKey === 'megh' ? 180 : 250);
      const saturation = 60 + intensity * 40;
      const lightness = 50 + normalized * 20;

      ctx.beginPath();
      ctx.moveTo(Math.cos(angle) * innerR, Math.sin(angle) * innerR);
      ctx.lineTo(Math.cos(angle) * (innerR + barLen), Math.sin(angle) * (innerR + barLen));
      ctx.strokeStyle = `hsla(${hue}, ${saturation}%, ${lightness}%, ${0.5 + normalized * 0.5})`;
      ctx.lineWidth = 1.5 + normalized * 2;
      ctx.lineCap = 'round';
      ctx.stroke();
    }
    ctx.restore();

    // ─── Mandala petals (outer rotating ring) ─────────────────────────
    const petalCount = 12;
    const petalRadius = 160 + Math.sin(breathePhaseRef.current) * (15 + intensity * 30);

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(innerRotationRef.current);

    for (let p = 0; p < petalCount; p++) {
      const angle = (p / petalCount) * TWO_PI;
      const px = Math.cos(angle) * petalRadius;
      const py = Math.sin(angle) * petalRadius;
      const petalSize = 12 + intensity * 18;

      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(angle + Math.PI / 2);

      // Diamond petal shape
      ctx.beginPath();
      ctx.moveTo(0, -petalSize);
      ctx.quadraticCurveTo(petalSize * 0.4, -petalSize * 0.3, 0, petalSize * 0.5);
      ctx.quadraticCurveTo(-petalSize * 0.4, -petalSize * 0.3, 0, -petalSize);

      const petalGrad = ctx.createLinearGradient(0, -petalSize, 0, petalSize * 0.5);
      petalGrad.addColorStop(0, `rgba(${ragaColor.r},${ragaColor.g},${ragaColor.b},${0.6 + intensity * 0.4})`);
      petalGrad.addColorStop(1, `rgba(${ragaColor.r * 0.3 | 0},${ragaColor.g * 0.3 | 0},${ragaColor.b * 0.5 | 0},0.1)`);
      ctx.fillStyle = petalGrad;
      ctx.fill();

      ctx.restore();
    }
    ctx.restore();

    // ─── Inner sacred geometry (Shatkona / hexagram) ─────────────────
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rotationRef.current * 0.3);

    const innerSize = 45 + Math.sin(breathePhaseRef.current * 1.5) * (5 + intensity * 15);
    const alpha = 0.3 + intensity * 0.5;

    // Two overlapping triangles
    for (let t = 0; t < 2; t++) {
      ctx.beginPath();
      for (let v = 0; v < 3; v++) {
        const a = (v / 3) * TWO_PI + (t * Math.PI / 3);
        const x = Math.cos(a) * innerSize;
        const y = Math.sin(a) * innerSize;
        v === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.strokeStyle = `rgba(${ragaColor.r},${ragaColor.g},${ragaColor.b},${alpha})`;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    ctx.restore();

    // ─── Center orb ──────────────────────────────────────────────────
    const orbR = 22 + Math.sin(breathePhaseRef.current * 2) * (3 + intensity * 8);
    const orbGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, orbR);
    orbGrad.addColorStop(0, `rgba(${ragaColor.r},${ragaColor.g},${ragaColor.b},1)`);
    orbGrad.addColorStop(0.5, `rgba(${ragaColor.r},${ragaColor.g},${ragaColor.b},0.6)`);
    orbGrad.addColorStop(1, `rgba(${ragaColor.r},${ragaColor.g},${ragaColor.b},0)`);
    ctx.beginPath();
    ctx.arc(cx, cy, orbR, 0, TWO_PI);
    ctx.fillStyle = orbGrad;
    ctx.fill();

    // ─── Floating particles ───────────────────────────────────────────
    if (isActive && intensity > 0.2) {
      const numParticles = Math.floor(intensity * 8);
      for (let i = 0; i < numParticles; i++) {
        const seed = (i + melodyNoteIndex * 0.1) * 137.508;
        const px = cx + Math.cos(seed) * (100 + Math.sin(timestamp * 0.001 + i) * 80);
        const py = cy + Math.sin(seed) * (100 + Math.cos(timestamp * 0.0013 + i) * 80);
        const pr = 2 + intensity * 3;
        const pa = 0.3 + intensity * 0.5;

        ctx.beginPath();
        ctx.arc(px, py, pr, 0, TWO_PI);
        ctx.fillStyle = `rgba(${ragaColor.r},${ragaColor.g},${ragaColor.b},${pa})`;
        ctx.fill();
      }
    }

    rafRef.current = requestAnimationFrame(draw);
  }, [isActive, db, frequencyData, activeRagaKey, melodyNoteIndex, ragaColor]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const resize = () => {
      const size = Math.min(canvas.parentElement.clientWidth, canvas.parentElement.clientHeight, 400);
      canvas.width = size;
      canvas.height = size;
    };
    resize();

    lastTimeRef.current = performance.now();
    rafRef.current = requestAnimationFrame(draw);

    const observer = new ResizeObserver(resize);
    observer.observe(canvas.parentElement);

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      observer.disconnect();
    };
  }, [draw]);

  return (
    <div className="relative flex items-center justify-center">
      {/* Outer glow ring */}
      <div
        className="absolute rounded-full transition-all duration-1000"
        style={{
          width: '110%',
          height: '110%',
          background: `radial-gradient(circle, ${raga.color}22 0%, transparent 70%)`,
          filter: 'blur(20px)',
        }}
      />
      <canvas
        ref={canvasRef}
        className="rounded-full"
        style={{ maxWidth: '400px', maxHeight: '400px' }}
      />
    </div>
  );
}
