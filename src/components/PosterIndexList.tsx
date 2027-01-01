import { ArrowUpRight } from 'lucide-react';
import type { Project } from '../data/studioData';

interface PosterIndexListProps {
  projects: Project[];
  onSelect: (project: Project) => void;
}

export function PosterIndexList({ projects, onSelect }: PosterIndexListProps) {
  return (
    <div className="divide-y divide-[#232730] border-t border-b border-[#232730]">
      {projects.map((project, index) => (
        <button
          key={project.id}
          type="button"
          onClick={() => onSelect(project)}
          className="group flex w-full items-center gap-5 py-5 text-left transition-colors duration-150 hover:bg-[#111317]/70 px-3 -mx-3 rounded-lg cursor-pointer"
        >
          <span className="hidden sm:inline font-mono text-xs text-[#8B929E] tabular-nums w-6 shrink-0">
            {String(index + 1).padStart(2, '0')}
          </span>

          <div
            className="h-20 w-16 shrink-0 overflow-hidden rounded-lg border border-[#232730] bg-[#07080A]"
            style={project.imageBg ? { backgroundColor: project.imageBg } : undefined}
          >
            <img
              src={project.image}
              alt={project.imageAlt}
              referrerPolicy="no-referrer"
              className={`h-full w-full transition-transform duration-200 group-hover:scale-105 ${
                project.imageFit === 'contain'
                  ? 'object-contain p-1'
                  : 'object-cover object-top'
              }`}
            />
          </div>

          <div className="min-w-0 flex-1">
            <h3 className="font-display text-lg font-semibold tracking-tight text-[#F4F5F7] transition-colors duration-150 group-hover:text-[#4ADE80] truncate">
              {project.title}
            </h3>
            <p className="mt-1 text-xs text-[#8B929E]">
              {project.category} · {project.year} · {project.location}
            </p>
            <p className="mt-1.5 hidden md:block max-w-[60ch] text-sm text-[#B4BAC4] truncate">
              {project.summary}
            </p>
          </div>

          <div className="hidden sm:flex items-center gap-6 shrink-0">
            <span className="font-mono text-xs text-[#8B929E] tabular-nums">
              {project.duration}
            </span>
            <span
              aria-hidden="true"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#232730] text-[#B4BAC4] transition-all duration-150 group-hover:border-[#F4F5F7] group-hover:bg-[#F4F5F7] group-hover:text-[#090A0C]"
            >
              <ArrowUpRight className="h-4 w-4" />
            </span>
          </div>
        </button>
      ))}
    </div>
  );
}
