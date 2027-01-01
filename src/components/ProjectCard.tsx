import { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import type { Project } from '../data/studioData';
import { formatProjectMeta } from '../utils/portfolio';

interface ProjectCardProps {
  project: Project;
  onSelect: (project: Project) => void;
}

export function ProjectCard({ project, onSelect }: ProjectCardProps) {
  const [imageFailed, setImageFailed] = useState(false);

  return (
    <article className="flex flex-col">
      <button
        type="button"
        onClick={() => onSelect(project)}
        className="group flex h-full w-full flex-col text-left cursor-pointer focus-visible:rounded-2xl"
      >
        <div
          className="relative aspect-[3/4] w-full overflow-hidden rounded-2xl border border-[#232730] bg-[#111317] transition-colors duration-200 group-hover:border-[#3A404D]"
          style={project.imageBg ? { backgroundColor: project.imageBg } : undefined}
        >
          {!imageFailed ? (
            <img
              src={project.image}
              alt={project.imageAlt}
              loading="lazy"
              referrerPolicy="no-referrer"
              onError={() => setImageFailed(true)}
              className={`h-full w-full transition-transform duration-300 ease-out group-hover:scale-[1.03] ${
                project.imageFit === 'contain'
                  ? 'object-contain p-3'
                  : 'object-cover object-top'
              }`}
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center bg-[#111317] p-6 text-center">
              <p className="font-display text-xl font-semibold text-[#F4F5F7]">
                {project.title}
              </p>
              <p className="mt-1 text-xs text-[#8B929E]">{project.client}</p>
            </div>
          )}
        </div>

        <div className="mt-4 flex flex-1 items-start justify-between gap-4">
          <div className="min-w-0">
            <h3 className="font-display text-lg font-semibold tracking-tight text-[#F4F5F7] transition-colors duration-150 group-hover:text-[#4ADE80]">
              {project.title}
            </h3>
            <p className="mt-1 text-xs text-[#8B929E]">
              {formatProjectMeta(project)}
            </p>
            <p className="mt-2 text-sm leading-relaxed text-[#B4BAC4]">
              {project.summary}
            </p>
          </div>

          <span
            aria-hidden="true"
            className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#232730] text-[#B4BAC4] transition-all duration-150 group-hover:border-[#F4F5F7] group-hover:bg-[#F4F5F7] group-hover:text-[#090A0C]"
          >
            <ArrowUpRight className="h-4 w-4" />
          </span>
        </div>
      </button>
    </article>
  );
}
