import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Maximize2,
  Pause,
  Play,
} from 'lucide-react';
import type { Project } from '../data/studioData';
import {
  calculateOrbitSlot,
  formatProjectMeta,
  getFrontOrbitIndex,
} from '../utils/portfolio';

interface PosterOrbitProps {
  projects: Project[];
  onOpenFullscreen: (project: Project) => void;
  onOrderSimilar: (category: string) => void;
}

const ORBIT_SPEED_RAD_PER_SEC = 2.2;

export function PosterOrbit({
  projects,
  onOpenFullscreen,
  onOrderSimilar,
}: PosterOrbitProps) {
  const [isPlaying, setIsPlaying] = useState(() => {
    if (typeof window === 'undefined') {
      return true;
    }
    return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });
  const [activeIndex, setActiveIndex] = useState(0);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const rotationRef = useRef(0);
  const targetRotationRef = useRef<number | null>(null);
  const isHoveredRef = useRef(false);
  const activeIndexRef = useRef(0);

  const count = projects.length;
  const activeProject = projects[Math.min(activeIndex, Math.max(0, count - 1))];

  const applyPositions = useCallback(
    (rotationRad: number) => {
      const stage = stageRef.current;
      const width = stage ? stage.clientWidth : 1000;
      const height = stage ? stage.clientHeight : 500;
      const radiusX =
        count <= 1 ? 0 : Math.min(width * (count > 8 ? 0.43 : 0.36), count > 8 ? 490 : 400);
      const radiusY = count <= 1 ? 0 : Math.min(height * 0.21, 98);

      for (let i = 0; i < count; i += 1) {
        const el = itemRefs.current[i];
        if (!el) {
          continue;
        }
        const pos = calculateOrbitSlot(i, count, rotationRad);
        const x = pos.xRatio * radiusX;
        const y = pos.yRatio * radiusY;

        el.style.transform = `translate3d(-50%, -50%, 0) translate3d(${x.toFixed(
          2
        )}px, ${y.toFixed(2)}px, 0) scale(${pos.scale.toFixed(3)})`;
        el.style.opacity = pos.opacity.toFixed(3);
        el.style.zIndex = String(pos.zIndex);
      }

      const front = getFrontOrbitIndex(count, rotationRad);
      if (front !== activeIndexRef.current) {
        activeIndexRef.current = front;
        setActiveIndex(front);
      }
    },
    [count]
  );

  // Reset rotation when filtered poster list changes
  useEffect(() => {
    rotationRef.current = 0;
    targetRotationRef.current = null;
    activeIndexRef.current = 0;
    setActiveIndex(0);
    applyPositions(0);
  }, [count, applyPositions]);

  // Recalculate orbital ellipse on container resize
  useEffect(() => {
    const handleResize = () => applyPositions(rotationRef.current);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [applyPositions]);

  // Butter-smooth 60fps orbit animation loop without per-frame React re-renders
  useEffect(() => {
    if (count <= 1) {
      applyPositions(0);
      return;
    }

    let frameId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      if (targetRotationRef.current !== null) {
        const diff = targetRotationRef.current - rotationRef.current;
        if (Math.abs(diff) < 0.002) {
          rotationRef.current = targetRotationRef.current;
          targetRotationRef.current = null;
        } else {
          rotationRef.current += diff * Math.min(1, dt * 11);
        }
        applyPositions(rotationRef.current);
      } else if (isPlaying && !isHoveredRef.current) {
        rotationRef.current += ORBIT_SPEED_RAD_PER_SEC * dt;
        applyPositions(rotationRef.current);
      }

      frameId = window.requestAnimationFrame(tick);
    };

    applyPositions(rotationRef.current);
    frameId = window.requestAnimationFrame(tick);

    return () => window.cancelAnimationFrame(frameId);
  }, [isPlaying, count, applyPositions]);

  const bringIndexToFront = (index: number) => {
    if (count <= 1) {
      return;
    }
    const desiredAngle = -(index / count) * Math.PI * 2;
    const current = rotationRef.current;
    // Choose shortest angular distance around the circle
    const fullTurn = Math.PI * 2;
    let delta = ((desiredAngle - current) % fullTurn + fullTurn * 1.5) % fullTurn - fullTurn * 0.5;
    targetRotationRef.current = current + delta;
  };

  const handleStep = (direction: 'prev' | 'next') => {
    if (count <= 1) {
      return;
    }
    const stepIndex =
      direction === 'next'
        ? (activeIndex + 1) % count
        : (activeIndex - 1 + count) % count;
    bringIndexToFront(stepIndex);
  };

  if (!activeProject) {
    return null;
  }

  return (
    <div className="space-y-4">
      {/* Dark Orbit Showcase Stage */}
      <div
        ref={stageRef}
        data-testid="poster-orbit-stage"
        data-playing={isPlaying ? 'true' : 'false'}
        onMouseEnter={() => {
          isHoveredRef.current = true;
        }}
        onMouseLeave={() => {
          isHoveredRef.current = false;
        }}
        className="relative isolate h-[410px] sm:h-[460px] lg:h-[500px] w-full overflow-hidden rounded-2xl border border-[#232730] bg-[#07080B]"
      >
        {/* Dynamic subtle green/red + active poster ambient glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_48%_55%_at_18%_45%,rgba(34,197,94,0.16),transparent_70%),radial-gradient(ellipse_48%_55%_at_82%_45%,rgba(239,68,68,0.16),transparent_70%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-500"
          style={{
            background: `radial-gradient(ellipse 46% 52% at 50% 52%, ${activeProject.accentColor}24, transparent 70%)`,
          }}
        />

        {/* Faint orbital ellipse guide track */}
        {count > 1 && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-[52%] h-[170px] w-[72%] max-w-[820px] -translate-x-1/2 -translate-y-1/2 rounded-[100%] border border-white/[0.06]"
          />
        )}

        {/* Orbiting Poster Cards */}
        {projects.map((project, index) => {
          const isFront = index === activeIndex;
          return (
            <button
              key={project.id}
              ref={(el) => {
                itemRefs.current[index] = el;
              }}
              type="button"
              onClick={() => {
                if (isFront || count === 1) {
                  onOpenFullscreen(project);
                } else {
                  bringIndexToFront(index);
                }
              }}
              aria-label={
                isFront
                  ? `Open ${project.title} fullscreen`
                  : `Bring ${project.title} to front`
              }
              className={`group absolute left-1/2 top-1/2 w-[190px] sm:w-[235px] lg:w-[260px] aspect-[3/4] overflow-hidden rounded-xl border bg-[#0B0D10] shadow-2xl shadow-black/85 transition-[border-color,box-shadow] duration-200 will-change-transform cursor-pointer ${
                isFront
                  ? 'border-[#4ADE80]/80 shadow-[0_0_28px_rgba(34,197,94,0.22),0_0_28px_rgba(239,68,68,0.22)]'
                  : 'border-[#2C313C] hover:border-[#EF4444]/60'
              }`}
              style={{
                transform: 'translate3d(-50%, -50%, 0)',
                backgroundColor: project.imageBg ?? '#0B0D10',
              }}
            >
              <img
                src={project.image}
                alt={project.imageAlt}
                referrerPolicy="no-referrer"
                draggable={false}
                className={`h-full w-full select-none ${
                  project.imageFit === 'contain'
                    ? 'object-contain p-2'
                    : 'object-cover object-top'
                }`}
              />
            </button>
          );
        })}

        {/* Floating Start / Stop Indicator Button on Stage Corner */}
        {count > 1 && (
          <button
            type="button"
            onClick={() => setIsPlaying((playing) => !playing)}
            aria-pressed={isPlaying}
            className="absolute right-4 top-4 z-[120] inline-flex items-center gap-2 rounded-md border border-[#2C313C] bg-[#0B0D10]/85 px-3.5 py-2 text-xs font-medium text-[#F4F5F7] backdrop-blur-sm transition-colors duration-150 hover:border-[#EF4444]/80 hover:text-[#F87171] cursor-pointer"
          >
            {isPlaying ? (
              <>
                <Pause className="h-3.5 w-3.5" />
                <span>Stop Orbit</span>
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5" />
                <span>Start Orbit</span>
              </>
            )}
          </button>
        )}

        {/* Quiet Position Counter */}
        <div className="pointer-events-none absolute left-4 top-4 z-[120] rounded-md bg-[#0B0D10]/70 px-3 py-1.5 font-mono text-xs text-[#B4BAC4] tabular-nums backdrop-blur-sm">
          {String(activeIndex + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}
        </div>
      </div>

      {/* Active Poster Info & Playback Controls Bar */}
      <div className="flex flex-col gap-4 rounded-2xl border border-[#232730] bg-[#111317] p-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="min-w-0">
          <h3 className="font-display text-xl font-semibold tracking-tight text-[#F4F5F7] truncate">
            {activeProject.title}
          </h3>
          <p className="mt-0.5 text-xs text-[#8B929E]">
            {formatProjectMeta(activeProject)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {count > 1 && (
            <>
              <button
                type="button"
                onClick={() => handleStep('prev')}
                aria-label="Previous orbiting poster"
                className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-[#2C313C] bg-[#16191F] text-[#F4F5F7] transition-colors duration-150 hover:bg-[#232730] cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => setIsPlaying((playing) => !playing)}
                aria-pressed={isPlaying}
                className={`inline-flex h-10 items-center justify-center gap-2 rounded-md border px-4 text-xs font-medium whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer ${
                  isPlaying
                    ? 'border-[#4ADE80]/55 bg-gradient-to-r from-[#13251A] to-[#261416] text-[#F4F5F7] hover:brightness-110'
                    : 'border-[#EF4444]/55 bg-[#231416] text-[#F87171] hover:bg-[#2E191C]'
                }`}
              >
                {isPlaying ? (
                  <>
                    <Pause className="h-3.5 w-3.5" />
                    <span>Stop</span>
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5" />
                    <span>Start</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => handleStep('next')}
                aria-label="Next orbiting poster"
                className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-[#2C313C] bg-[#16191F] text-[#F4F5F7] transition-colors duration-150 hover:bg-[#232730] cursor-pointer"
              >
                <ArrowRight className="h-4 w-4" />
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => onOpenFullscreen(activeProject)}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-[#F4F5F7] px-4 text-xs font-medium text-[#090A0C] whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-white cursor-pointer"
          >
            <Maximize2 className="h-3.5 w-3.5" />
            <span>Fullscreen</span>
          </button>

          <button
            type="button"
            onClick={() => onOrderSimilar(activeProject.category)}
            className="inline-flex h-10 items-center justify-center gap-1.5 px-2 text-xs font-medium text-[#F87171] whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-[#4ADE80] cursor-pointer"
          >
            <span>Order similar</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
