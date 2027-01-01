import { useEffect, useRef } from 'react';

/**
 * Custom 60fps Dark Pro logo cursor for desktop fine-pointer devices.
 * Uses direct transform writes with zero per-frame React re-renders and
 * falls back gracefully to the native cursor on touch / reduced-motion devices.
 */
export function LogoCursor() {
  const badgeRef = useRef<HTMLDivElement | null>(null);
  const dotRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }
    const finePointer = window.matchMedia('(pointer: fine)').matches;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!finePointer || reducedMotion) {
      return;
    }

    document.body.classList.add('has-logo-cursor');

    let targetX = -100;
    let targetY = -100;
    let currentX = -100;
    let currentY = -100;
    let isInteractive = false;
    let isVisible = false;
    let frameId = 0;

    const updateVisibility = (visible: boolean) => {
      isVisible = visible;
      if (badgeRef.current) {
        badgeRef.current.style.opacity = visible ? '1' : '0';
      }
      if (dotRef.current) {
        dotRef.current.style.opacity = visible ? '1' : '0';
      }
    };

    const handleMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') {
        return;
      }
      targetX = event.clientX;
      targetY = event.clientY;
      if (!isVisible) {
        currentX = targetX;
        currentY = targetY;
        updateVisibility(true);
      }

      const target = event.target as HTMLElement | null;
      isInteractive = Boolean(
        target?.closest('a, button, input, select, textarea, label, [role="button"]')
      );
    };

    const handleLeave = () => updateVisibility(false);
    const handleEnter = () => updateVisibility(true);

    const tick = () => {
      currentX += (targetX - currentX) * 0.24;
      currentY += (targetY - currentY) * 0.24;

      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${targetX}px, ${targetY}px, 0) translate(-50%, -50%)`;
      }
      if (badgeRef.current) {
        const scale = isInteractive ? 1.18 : 1;
        badgeRef.current.style.transform = `translate3d(${currentX + 18}px, ${
          currentY + 18
        }px, 0) translate(-50%, -50%) scale(${scale})`;
        badgeRef.current.style.boxShadow = isInteractive
          ? '-3px 0 12px rgba(74, 222, 128, 0.55), 3px 0 12px rgba(239, 68, 68, 0.55)'
          : '0 8px 18px rgba(0, 0, 0, 0.72)';
      }

      frameId = window.requestAnimationFrame(tick);
    };

    window.addEventListener('pointermove', handleMove, { passive: true });
    document.addEventListener('mouseleave', handleLeave);
    document.addEventListener('mouseenter', handleEnter);
    frameId = window.requestAnimationFrame(tick);

    return () => {
      document.body.classList.remove('has-logo-cursor');
      window.removeEventListener('pointermove', handleMove);
      document.removeEventListener('mouseleave', handleLeave);
      document.removeEventListener('mouseenter', handleEnter);
      window.cancelAnimationFrame(frameId);
    };
  }, []);

  return (
    <div aria-hidden="true" className="hidden [@media(pointer:fine)]:block">
      {/* Exact pinpoint hotspot dot */}
      <div
        ref={dotRef}
        className="pointer-events-none fixed left-0 top-0 z-[220] h-2 w-2 rounded-full bg-gradient-to-r from-[#4ADE80] to-[#EF4444] shadow-[0_0_8px_rgba(74,222,128,0.85),0_0_8px_rgba(239,68,68,0.75)] opacity-0 transition-opacity duration-150 will-change-transform"
      />
      {/* Trailing compact Dark Pro logo emblem */}
      <div
        ref={badgeRef}
        className="pointer-events-none fixed left-0 top-0 z-[219] flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-[#4ADE80] via-[#1F242E] to-[#EF4444] p-[1.5px] opacity-0 transition-[opacity,box-shadow] duration-150 will-change-transform"
      >
        <div className="flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-black">
          <svg viewBox="0 0 100 100" className="h-full w-full" aria-hidden="true">
          <rect width="100" height="100" rx="50" fill="#000000" />
          <text
            x="45"
            y="54"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="24"
            fontWeight="600"
            letterSpacing="0.5"
            style={{ fontFamily: "'Georgia', 'Times New Roman', serif" }}
          >
            DP
          </text>
          <circle cx="71" cy="46.5" r="7" fill="none" stroke="#FFFFFF" strokeWidth="2.1" />
          <path
            d="M71 42 L72.2 45.3 L75.5 46.5 L72.2 47.7 L71 51 L69.8 47.7 L66.5 46.5 L69.8 45.3 Z"
            fill="#FFFFFF"
          />
          <text
            x="50"
            y="71"
            textAnchor="middle"
            fill="#D1D5DB"
            fontSize="7"
            letterSpacing="2.4"
            style={{ fontFamily: "'DM Sans', system-ui, sans-serif" }}
          >
            PRO.
          </text>
          </svg>
        </div>
      </div>
    </div>
  );
}
