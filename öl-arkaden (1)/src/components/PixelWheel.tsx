import React, { useEffect, useRef, useState } from 'react';
import { Punishment } from '../types';
import { chiptune } from '../utils/chiptune';

interface PixelWheelProps {
  items: Punishment[];
  isSpinning: boolean;
  onSpinStart: () => void;
  onTickItem?: (item: Punishment | null) => void;
  onSpinEnd: (winner: Punishment) => void;
  disabled?: boolean;
}

const WEDGE_PALETTE = [
  { bg: '#D97706', text: '#11131C' }, // Amber beer gold
  { bg: '#252A3D', text: '#F8FAFC' }, // Arcade slate
  { bg: '#059669', text: '#11131C' }, // Retro emerald
  { bg: '#B91C1C', text: '#F8FAFC' }, // Cartridge red
  { bg: '#3730A3', text: '#F8FAFC' }, // 8-bit indigo
  { bg: '#0F766E', text: '#F8FAFC' }, // Pixel teal
];

interface SliceGeometry {
  startOffset: number;
  sweep: number;
}

function getSliceAngles(items: Punishment[]): SliceGeometry[] {
  if (items.length === 0) return [];
  const weights = items.map((item) => (item.isDeathPenalty ? 0.42 : 1));
  const totalWeight = weights.reduce((acc, w) => acc + w, 0);
  let cursor = 0;
  return weights.map((w) => {
    const sweep = (w / totalWeight) * Math.PI * 2;
    const slice = { startOffset: cursor, sweep };
    cursor += sweep;
    return slice;
  });
}

function getPointerIndex(rotation: number, items: Punishment[]): number {
  if (items.length === 0) return -1;
  const twoPi = Math.PI * 2;
  const rel = (((-Math.PI / 2 - rotation) % twoPi) + twoPi) % twoPi;
  const slices = getSliceAngles(items);
  for (let i = 0; i < slices.length; i++) {
    if (rel >= slices[i].startOffset && rel < slices[i].startOffset + slices[i].sweep) {
      return i;
    }
  }
  return items.length - 1;
}

export const PixelWheel: React.FC<PixelWheelProps> = ({
  items,
  isSpinning,
  onSpinStart,
  onTickItem,
  onSpinEnd,
  disabled = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rotationRef = useRef<number>(0);
  const velocityRef = useRef<number>(0);
  const animRef = useRef<number | null>(null);
  const lastIndexRef = useRef<number>(-1);
  const spinningRef = useRef<boolean>(false);
  const [clackerKick, setClackerKick] = useState(false);
  const [bulbPhase, setBulbPhase] = useState(0);

  // Marquee lights toggle gently
  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;
    const interval = window.setInterval(
      () => {
        setBulbPhase((p) => (p + 1) % 2);
      },
      isSpinning ? 140 : 650
    );
    return () => window.clearInterval(interval);
  }, [isSpinning]);

  const drawWheel = (rot: number, phase: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const size = 440;
    if (canvas.width !== size * dpr || canvas.height !== size * dpr) {
      canvas.width = size * dpr;
      canvas.height = size * dpr;
    }
    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, size, size);

    const cx = size / 2;
    const cy = size / 2;
    const outerRadius = 206;
    const wheelRadius = 184;

    // Outer pixel arcade bezel
    ctx.beginPath();
    ctx.arc(cx, cy, outerRadius, 0, Math.PI * 2);
    ctx.fillStyle = '#090A0F';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(cx, cy, outerRadius - 5, 0, Math.PI * 2);
    ctx.fillStyle = '#1E2334';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#363D57';
    ctx.stroke();

    // 16 Arcade Marquee Bulbs around the bezel
    const bulbCount = 16;
    for (let i = 0; i < bulbCount; i++) {
      const angle = (i * 2 * Math.PI) / bulbCount - Math.PI / 2;
      const bx = cx + Math.cos(angle) * (outerRadius - 14);
      const by = cy + Math.sin(angle) * (outerRadius - 14);
      const lit = i % 2 === phase;
      ctx.fillStyle = lit ? '#FBBF24' : '#475569';
      ctx.fillRect(Math.round(bx - 4), Math.round(by - 4), 8, 8);
      if (lit) {
        ctx.fillStyle = '#FEF3C7';
        ctx.fillRect(Math.round(bx - 2), Math.round(by - 2), 4, 4);
      }
    }

    if (items.length === 0) {
      ctx.beginPath();
      ctx.arc(cx, cy, wheelRadius, 0, Math.PI * 2);
      ctx.fillStyle = '#1B1F2E';
      ctx.fill();
      ctx.fillStyle = '#94A3B8';
      ctx.font = '600 16px "Pixelify Sans", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Inga aktiva straff valda', cx, cy);
      ctx.restore();
      return;
    }

    const slices = getSliceAngles(items);
    const activeIndex = getPointerIndex(rot, items);

    // Draw each wedge
    items.forEach((item, i) => {
      const { startOffset, sweep } = slices[i];
      const start = rot + startOffset;
      const end = start + sweep;
      const isDeath = Boolean(item.isDeathPenalty);

      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, wheelRadius, start, end);
      ctx.closePath();

      if (isDeath) {
        // Distinct obsidian-crimson boss wedge
        const grad = ctx.createRadialGradient(cx, cy, 24, cx, cy, wheelRadius);
        grad.addColorStop(0, '#180404');
        grad.addColorStop(0.55, '#7F1D1D');
        grad.addColorStop(1, '#450A0A');
        ctx.fillStyle = grad;
        ctx.fill();

        // Pulsing gold/red hazard highlight along outer arc
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, wheelRadius - 5, start + 0.005, end - 0.005);
        ctx.lineWidth = 4;
        ctx.strokeStyle = phase === 0 ? '#FBBF24' : '#EF4444';
        ctx.stroke();
        ctx.restore();
      } else {
        const palette = WEDGE_PALETTE[i % WEDGE_PALETTE.length];
        ctx.fillStyle = palette.bg;
        ctx.fill();
      }

      if (i === activeIndex) {
        ctx.fillStyle = isDeath ? 'rgba(251, 191, 36, 0.22)' : 'rgba(255, 255, 255, 0.12)';
        ctx.fill();
      }

      ctx.lineWidth = isDeath ? 3 : 2.5;
      ctx.strokeStyle = isDeath ? '#FBBF24' : '#090A0F';
      ctx.stroke();

      // Wedge label
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(start + sweep / 2);
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';

      if (isDeath) {
        ctx.fillStyle = '#FDE68A';
        ctx.font = '700 10px "Pixelify Sans", monospace';
        ctx.fillText('DÖDSSTRAFFET', wheelRadius - 22, 0);
        // Tiny pixel skull square marker near rim
        ctx.fillStyle = '#EF4444';
        ctx.fillRect(wheelRadius - 17, -4, 8, 8);
        ctx.fillStyle = '#FDE68A';
        ctx.fillRect(wheelRadius - 15, -2, 2, 2);
        ctx.fillRect(wheelRadius - 11, -2, 2, 2);
      } else {
        const palette = WEDGE_PALETTE[i % WEDGE_PALETTE.length];
        ctx.fillStyle = palette.text;

        const fontSize = items.length > 16 ? 10 : items.length > 12 ? 11 : 13;
        ctx.font = `700 ${fontSize}px "Pixelify Sans", monospace`;

        const maxChars = items.length > 16 ? 15 : 17;
        const label =
          item.title.length > maxChars ? `${item.title.slice(0, maxChars - 1)}…` : item.title;

        const iconTag = item.category === 'ol' ? 'ÖL' : 'SPEL';
        ctx.fillText(label, wheelRadius - 26, 0);

        ctx.font = '700 8px "IBM Plex Mono", monospace';
        ctx.globalAlpha = 0.78;
        ctx.fillText(iconTag, wheelRadius - 7, 0);
      }
      ctx.restore();
    });

    // Rim pegs at every slice boundary
    for (let i = 0; i < items.length; i++) {
      const pegAngle = rot + slices[i].startOffset;
      const px = cx + Math.cos(pegAngle) * (wheelRadius - 4);
      const py = cy + Math.sin(pegAngle) * (wheelRadius - 4);
      ctx.fillStyle = '#090A0F';
      ctx.fillRect(Math.round(px - 4), Math.round(py - 4), 8, 8);
      ctx.fillStyle = items[i]?.isDeathPenalty ? '#EF4444' : '#FBBF24';
      ctx.fillRect(Math.round(px - 2), Math.round(py - 2), 4, 4);
    }

    // Center arcade hub
    ctx.beginPath();
    ctx.arc(cx, cy, 32, 0, Math.PI * 2);
    ctx.fillStyle = '#090A0F';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(cx, cy, 27, 0, Math.PI * 2);
    ctx.fillStyle = '#F59E0B';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(cx, cy, 20, 0, Math.PI * 2);
    ctx.fillStyle = '#11131C';
    ctx.fill();

    ctx.fillStyle = '#FBBF24';
    ctx.font = '700 13px "Pixelify Sans", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('8-BIT', cx, cy);

    ctx.restore();
  };

  useEffect(() => {
    drawWheel(rotationRef.current, bulbPhase);
  }, [items, bulbPhase]);

  useEffect(() => {
    return () => {
      if (animRef.current !== null) {
        cancelAnimationFrame(animRef.current);
      }
    };
  }, []);

  const triggerSpin = () => {
    if (spinningRef.current || isSpinning || disabled || items.length === 0) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    onSpinStart();
    chiptune.playSpinStart();

    if (prefersReduced) {
      const randomSteps = Math.random() * Math.PI * 2;
      rotationRef.current = (rotationRef.current + randomSteps) % (Math.PI * 2);
      drawWheel(rotationRef.current, bulbPhase);
      const winnerIdx = getPointerIndex(rotationRef.current, items);
      const winner = items[winnerIdx];
      if (winner) onSpinEnd(winner);
      return;
    }

    spinningRef.current = true;
    velocityRef.current = 0.36 + Math.random() * 0.22;
    const initialVelocity = velocityRef.current;
    let lastTime = performance.now();

    const step = (now: number) => {
      const dt = Math.min(32, now - lastTime) / 16.667;
      lastTime = now;

      rotationRef.current += velocityRef.current * dt;
      const friction = velocityRef.current > 0.08 ? 0.985 : 0.976;
      velocityRef.current *= Math.pow(friction, dt);

      const currentIdx = getPointerIndex(rotationRef.current, items);
      if (currentIdx !== lastIndexRef.current && currentIdx >= 0) {
        lastIndexRef.current = currentIdx;
        const speedRatio = Math.min(1, velocityRef.current / initialVelocity);
        chiptune.playTick(speedRatio);
        setClackerKick(true);
        window.setTimeout(() => setClackerKick(false), 65);
        if (onTickItem && items[currentIdx]) {
          onTickItem(items[currentIdx]);
        }
      }

      drawWheel(rotationRef.current, bulbPhase);

      if (velocityRef.current > 0.0022) {
        animRef.current = requestAnimationFrame(step);
      } else {
        spinningRef.current = false;
        velocityRef.current = 0;
        const winnerIdx = getPointerIndex(rotationRef.current, items);
        const winner = items[winnerIdx];
        if (winner) {
          onSpinEnd(winner);
        }
      }
    };

    animRef.current = requestAnimationFrame(step);
  };

  const triggerSpinRef = useRef<() => void>(() => {});
  triggerSpinRef.current = triggerSpin;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code !== 'Space') return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'BUTTON') {
        return;
      }
      e.preventDefault();
      triggerSpinRef.current();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <div className="flex flex-col items-center">
      {/* Wheel Stage */}
      <div className="relative flex items-center justify-center w-full max-w-[440px] aspect-square">
        {/* Top Pixel Pointer / Clacker */}
        <div
          className="absolute -top-3 left-1/2 -translate-x-1/2 z-20 pointer-events-none transition-transform duration-75"
          style={{
            transform: `translateX(-50%) rotate(${clackerKick ? '-16deg' : '0deg'})`,
            transformOrigin: '50% 6px',
          }}
          aria-hidden="true"
        >
          <svg width="36" height="40" viewBox="0 0 18 20" shapeRendering="crispEdges">
            <rect x="6" y="0" width="6" height="4" fill="#090A0F" />
            <rect x="4" y="2" width="10" height="6" fill="#EF4444" />
            <rect x="6" y="4" width="6" height="4" fill="#FCA5A5" />
            <rect x="5" y="8" width="8" height="4" fill="#EF4444" />
            <rect x="7" y="12" width="4" height="4" fill="#DC2626" />
            <rect x="8" y="16" width="2" height="3" fill="#090A0F" />
            <rect x="3" y="2" width="1" height="6" fill="#090A0F" />
            <rect x="14" y="2" width="1" height="6" fill="#090A0F" />
          </svg>
        </div>

        <canvas
          ref={canvasRef}
          onClick={triggerSpin}
          className={`w-full h-full max-w-[440px] max-h-[440px] select-none ${
            disabled || isSpinning || items.length === 0 ? 'cursor-not-allowed' : 'cursor-pointer'
          }`}
          aria-label="Slumphjul för retro spelkväll"
        />
      </div>

      {/* Primary Tactile Arcade Button */}
      <div className="mt-6 w-full max-w-[380px]">
        <button
          type="button"
          onClick={triggerSpin}
          disabled={disabled || isSpinning || items.length === 0}
          className="pixel-btn w-full py-4 px-6 bg-[#F59E0B] hover:bg-[#FBBF24] disabled:bg-[#363D57] disabled:text-[#94A3B8] text-[#11131C] font-pixel text-xl sm:text-2xl font-bold tracking-wide uppercase whitespace-nowrap cursor-pointer disabled:cursor-not-allowed"
        >
          {isSpinning ? 'SNURRAR HJULET...' : 'FÖRLORAT! SNURRA STRAFF'}
        </button>
        <p className="mt-2.5 text-center text-xs text-[#94A3B8]">
          Tips: Klicka på hjulet eller tryck <span className="text-[#FDE68A] font-semibold">SPACE</span> för att snurra
        </p>
      </div>
    </div>
  );
};
