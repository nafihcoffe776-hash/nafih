import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Info,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { Project } from '../data/studioData';
import { formatProjectMeta } from '../utils/portfolio';

interface ProjectLightboxProps {
  project: Project | null;
  allProjects: Project[];
  onSelectProject: (project: Project) => void;
  onClose: () => void;
  onNavigate: (direction: 'prev' | 'next') => void;
  onInquireSimilar: (discipline: string) => void;
}

export function ProjectLightbox({
  project,
  allProjects,
  onSelectProject,
  onClose,
  onNavigate,
  onInquireSimilar,
}: ProjectLightboxProps) {
  const [imageFailed, setImageFailed] = useState(false);
  const [zoomed, setZoomed] = useState(false);
  const [showInfo, setShowInfo] = useState(false);

  useEffect(() => {
    setImageFailed(false);
    setZoomed(false);
  }, [project?.id]);

  useEffect(() => {
    if (!project) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      } else if (event.key === 'ArrowRight') {
        onNavigate('next');
      } else if (event.key === 'ArrowLeft') {
        onNavigate('prev');
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [project, onClose, onNavigate]);

  if (!project) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="lightbox-title"
      className="fixed inset-0 z-50 flex flex-col bg-[#050608]/96 text-[#F4F5F7] backdrop-blur-md"
    >
      {/* Top Cinema Control Bar */}
      <div className="flex items-center justify-between gap-4 border-b border-[#1E222A] px-4 py-3 sm:px-6">
        <div className="min-w-0">
          <h2
            id="lightbox-title"
            className="font-display text-base sm:text-lg font-semibold tracking-tight text-[#F4F5F7] truncate"
          >
            {project.title}
          </h2>
          <p className="text-xs text-[#8B929E] truncate">
            {formatProjectMeta(project)}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setZoomed((value) => !value)}
            aria-pressed={zoomed}
            aria-label={zoomed ? 'Fit poster to screen' : 'Zoom in on poster'}
            className="inline-flex h-10 items-center gap-1.5 rounded-md border border-[#2C313C] bg-[#111317] px-3 text-xs font-medium text-[#F4F5F7] transition-colors duration-150 hover:bg-[#1E222A] cursor-pointer"
          >
            {zoomed ? <ZoomOut className="h-4 w-4" /> : <ZoomIn className="h-4 w-4" />}
            <span className="hidden sm:inline">{zoomed ? 'Fit' : 'Zoom'}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowInfo((value) => !value)}
            aria-pressed={showInfo}
            aria-label={showInfo ? 'Hide poster details' : 'Show poster details'}
            className={`inline-flex h-10 items-center gap-1.5 rounded-md border px-3 text-xs font-medium transition-colors duration-150 cursor-pointer ${
              showInfo
                ? 'border-[#4ADE80] bg-[#14231A] text-[#4ADE80]'
                : 'border-[#2C313C] bg-[#111317] text-[#F4F5F7] hover:bg-[#1E222A]'
            }`}
          >
            <Info className="h-4 w-4" />
            <span className="hidden sm:inline">Details</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close poster preview"
            className="inline-flex h-10 w-10 items-center justify-center rounded-md bg-[#F4F5F7] text-[#090A0C] transition-colors duration-150 hover:bg-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Main Pure Poster Canvas + Optional Details Drawer */}
      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        <div
          className={`relative flex min-h-0 flex-1 items-center justify-center ${
            zoomed ? 'overflow-auto p-6 items-start' : 'p-4 sm:p-8'
          }`}
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              onClose();
            }
          }}
        >
          {/* Floating Left/Right Arrows */}
          <button
            type="button"
            onClick={() => onNavigate('prev')}
            aria-label="Previous poster"
            className="fixed sm:absolute left-3 sm:left-5 top-1/2 -translate-y-1/2 z-10 inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#2C313C] bg-[#0B0D10]/85 text-[#F4F5F7] backdrop-blur-sm transition-colors duration-150 hover:border-[#F4F5F7] hover:bg-[#16191F] cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>

          {!imageFailed ? (
            <img
              src={project.image}
              alt={project.imageAlt}
              referrerPolicy="no-referrer"
              onClick={() => setZoomed((value) => !value)}
              onError={() => setImageFailed(true)}
              className={`rounded-lg shadow-2xl shadow-black/90 transition-transform duration-200 select-none ${
                zoomed
                  ? 'w-auto max-w-none cursor-zoom-out h-[135vh]'
                  : 'max-h-full max-w-full object-contain cursor-zoom-in'
              }`}
            />
          ) : (
            <div className="flex aspect-[3/4] h-80 items-center justify-center rounded-xl border border-[#232730] bg-[#111317] p-8 text-center">
              <p className="font-display text-2xl font-semibold text-[#F4F5F7]">
                {project.title}
              </p>
            </div>
          )}

          <button
            type="button"
            onClick={() => onNavigate('next')}
            aria-label="Next poster"
            className="fixed sm:absolute right-3 sm:right-5 top-1/2 -translate-y-1/2 z-10 inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#2C313C] bg-[#0B0D10]/85 text-[#F4F5F7] backdrop-blur-sm transition-colors duration-150 hover:border-[#F4F5F7] hover:bg-[#16191F] cursor-pointer"
          >
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        {/* Toggleable Side Details Panel */}
        {showInfo && (
          <aside className="w-full max-w-sm shrink-0 overflow-y-auto border-l border-[#1E222A] bg-[#0D0F13] p-6 space-y-6">
            <div>
              <h3 className="font-display text-base font-semibold text-[#F4F5F7]">
                Poster Breakdown
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#B4BAC4]">
                {project.summary}
              </p>
            </div>

            <dl className="grid grid-cols-2 gap-4 border-y border-[#1E222A] py-4 text-sm">
              <div>
                <dt className="text-xs text-[#8B929E]">Series</dt>
                <dd className="mt-0.5 font-medium text-[#F4F5F7]">{project.client}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#8B929E]">Turnaround</dt>
                <dd className="mt-0.5 font-medium text-[#F4F5F7] tabular-nums">
                  {project.duration}
                </dd>
              </div>
            </dl>

            <div>
              <h4 className="font-display text-sm font-semibold text-[#F4F5F7]">
                The Brief
              </h4>
              <p className="mt-1.5 text-sm leading-relaxed text-[#B4BAC4]">
                {project.challenge}
              </p>
            </div>

            <div>
              <h4 className="font-display text-sm font-semibold text-[#F4F5F7]">
                Direction
              </h4>
              <p className="mt-1.5 text-sm leading-relaxed text-[#B4BAC4]">
                {project.approach}
              </p>
            </div>

            <div>
              <h4 className="font-display text-sm font-semibold text-[#F4F5F7]">
                Specs
              </h4>
              <ul className="mt-2 divide-y divide-[#1E222A] border-y border-[#1E222A]">
                {project.deliverables.map((item) => (
                  <li key={item} className="py-2 text-xs text-[#B4BAC4]">
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            <button
              type="button"
              onClick={() => onInquireSimilar(project.category)}
              className="w-full inline-flex items-center justify-center gap-2 rounded-md bg-[#F4F5F7] px-5 py-2.5 text-sm font-medium text-[#090A0C] transition-colors duration-150 hover:bg-white cursor-pointer"
            >
              <span>Order a similar poster</span>
              <ArrowUpRight className="h-4 w-4" />
            </button>
          </aside>
        )}
      </div>

      {/* Bottom Thumbnail Quick-Jump Strip */}
      <div className="flex items-center justify-center gap-2.5 overflow-x-auto border-t border-[#1E222A] bg-[#08090C] px-4 py-3">
        {allProjects.map((item) => {
          const isCurrent = item.id === project.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectProject(item)}
              aria-label={`Jump to ${item.title}`}
              aria-current={isCurrent ? 'true' : undefined}
              className={`relative h-14 w-11 shrink-0 overflow-hidden rounded-md border transition-all duration-150 cursor-pointer ${
                isCurrent
                  ? 'border-[#4ADE80] opacity-100 scale-105'
                  : 'border-[#232730] opacity-55 hover:opacity-100'
              }`}
            >
              <img
                src={item.image}
                alt=""
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover object-top"
              />
            </button>
          );
        })}
      </div>
    </div>
  );
}
