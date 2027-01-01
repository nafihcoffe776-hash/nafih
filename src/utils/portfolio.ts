import type { Project, ProjectFilter } from '../data/studioData';

export interface InquiryFormData {
  name: string;
  email: string;
  company: string;
  service: string;
  budget: string;
  brief: string;
}

export interface InquiryFormErrors {
  name?: string;
  email?: string;
  service?: string;
  budget?: string;
  brief?: string;
}

export function filterProjects(projects: Project[], filter: ProjectFilter): Project[] {
  if (filter === 'All Posters') {
    return projects;
  }
  return projects.filter((project) => project.category === filter);
}

export function countProjectsByCategory(
  projects: Project[],
  filter: ProjectFilter
): number {
  return filterProjects(projects, filter).length;
}

export function getAdjacentProject(
  projects: Project[],
  currentId: string,
  direction: 'next' | 'prev'
): Project | null {
  if (projects.length === 0) {
    return null;
  }
  const index = projects.findIndex((item) => item.id === currentId);
  if (index === -1) {
    return null;
  }
  const offset = direction === 'next' ? 1 : -1;
  const targetIndex = (index + offset + projects.length) % projects.length;
  return projects[targetIndex];
}

export function formatProjectMeta(
  project: Pick<Project, 'category' | 'year' | 'location'>
): string {
  return `${project.category} · ${project.year} · ${project.location}`;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateInquiryForm(data: InquiryFormData): InquiryFormErrors {
  const errors: InquiryFormErrors = {};

  if (!data.name.trim() || data.name.trim().length < 2) {
    errors.name = 'Please enter your name.';
  }

  if (!data.email.trim()) {
    errors.email = 'Please enter your email or Instagram handle.';
  } else if (!EMAIL_PATTERN.test(data.email.trim())) {
    errors.email = 'Please enter a valid email address.';
  }

  if (!data.service.trim()) {
    errors.service = 'Please select a poster service.';
  }

  if (!data.budget.trim()) {
    errors.budget = 'Please choose an estimated budget range.';
  }

  if (!data.brief.trim() || data.brief.trim().length < 10) {
    errors.brief = 'Please share a short poster idea (at least 10 characters).';
  }

  return errors;
}

export function hasValidationErrors(errors: InquiryFormErrors): boolean {
  return Object.keys(errors).length > 0;
}

export function generateInquiryReference(sequence: number, year = 2026): string {
  const padded = String(Math.max(1, sequence)).padStart(3, '0');
  return `DP-${year}-${padded}`;
}

export interface OrbitPosition {
  xRatio: number;
  yRatio: number;
  scale: number;
  opacity: number;
  zIndex: number;
  depth: number;
  angle: number;
}

export function calculateOrbitSlot(
  index: number,
  total: number,
  rotationRad: number
): OrbitPosition {
  if (total <= 1) {
    return {
      xRatio: 0,
      yRatio: 0,
      scale: 1,
      opacity: 1,
      zIndex: 100,
      depth: 1,
      angle: 0,
    };
  }

  const angle = rotationRad + (index / total) * Math.PI * 2;
  // cos(angle) = 1 at front center, -1 directly behind
  const depth = (Math.cos(angle) + 1) / 2;
  const xRatio = Math.sin(angle);
  const yRatio = -Math.cos(angle) * 0.24;
  const scale = 0.56 + depth * 0.44;
  const opacity = 0.34 + depth * 0.66;
  const zIndex = Math.round(depth * 100);

  return {
    xRatio,
    yRatio,
    scale,
    opacity,
    zIndex,
    depth,
    angle,
  };
}

export function getFrontOrbitIndex(total: number, rotationRad: number): number {
  if (total <= 1) {
    return 0;
  }

  let bestIndex = 0;
  let bestDepth = -Infinity;

  for (let i = 0; i < total; i += 1) {
    const angle = rotationRad + (i / total) * Math.PI * 2;
    const depth = Math.cos(angle);
    if (depth > bestDepth) {
      bestDepth = depth;
      bestIndex = i;
    }
  }

  return bestIndex;
}

export function isSafeImageUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) {
    return false;
  }
  if (trimmed.startsWith('/assets/') || trimmed.startsWith('/uploads/')) {
    return !trimmed.includes('..');
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function mergePosters(
  basePosters: Project[],
  customPosters: Project[],
  deletedPosterIds: string[]
): Project[] {
  const hidden = new Set(deletedPosterIds);
  const filteredBase = basePosters.filter((p) => !hidden.has(p.id));
  const filteredCustom = customPosters.filter((p) => !hidden.has(p.id));
  return [...filteredCustom, ...filteredBase];
}

