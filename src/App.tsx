import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  Copy,
  ExternalLink,
  Instagram,
  LayoutGrid,
  List,
  Lock,
  Mail,
  Orbit,
  Phone,
} from 'lucide-react';
import {
  CLIENT_LIST,
  HERO_POSTERS,
  JOURNAL_ENTRIES,
  MARQUEE_ITEMS,
  PROJECTS,
  SERVICES,
  STUDIO_EMAIL,
  STUDIO_INSTAGRAM,
  STUDIO_INSTAGRAM_URL,
  STUDIO_METRICS,
  STUDIO_PHONE,
  STUDIO_PHONE_HREF,
  STUDIO_PINTEREST_ID,
  STUDIO_PINTEREST_NAME,
  STUDIO_PINTEREST_URL,
  STUDIO_PRONOUNS,
  TESTIMONIALS,
  TOOL_LIST,
  type JournalEntry,
  type Project,
  type ProjectFilter,
} from './data/studioData';
import {
  countProjectsByCategory,
  filterProjects,
  getAdjacentProject,
  mergePosters,
} from './utils/portfolio';
import { Header } from './components/Header';
import { LogoCursor } from './components/LogoCursor';
import { DarkProAvatar } from './components/DarkProAvatar';
import { ProjectCard } from './components/ProjectCard';
import { PosterOrbit } from './components/PosterOrbit';
import { PosterIndexList } from './components/PosterIndexList';
import { ProjectLightbox } from './components/ProjectLightbox';
import { InquiryModal } from './components/InquiryModal';
import { JournalModal } from './components/JournalModal';
import { AdminModal } from './components/AdminModal';
import { AuthModal, type CustomerUser } from './components/AuthModal';

type ViewMode = 'orbit' | 'grid' | 'list';

const FILTER_OPTIONS: ProjectFilter[] = [
  'All Posters',
  'Promotional',
  'Seasonal',
  'Character Art',
];

export default function App() {
  const [activeFilter, setActiveFilter] = useState<ProjectFilter>('All Posters');
  const [viewMode, setViewMode] = useState<ViewMode>('orbit');
  const [customPosters, setCustomPosters] = useState<Project[]>([]);
  const [deletedPosterIds, setDeletedPosterIds] = useState<string[]>([]);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [expandedServiceId, setExpandedServiceId] = useState<string>('promo-posters');
  const [activeJournal, setActiveJournal] = useState<JournalEntry | null>(null);
  const [inquiryOpen, setInquiryOpen] = useState(false);
  const [inquiryService, setInquiryService] = useState<string | undefined>(undefined);
  const [adminOpen, setAdminOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  // Keep customer auth token strictly in React memory (never localStorage/sessionStorage)
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [authUser, setAuthUser] = useState<CustomerUser | null>(null);
  const [emailCopied, setEmailCopied] = useState(false);
  const [phoneCopied, setPhoneCopied] = useState(false);

  const handleLogout = useCallback(async () => {
    if (authToken) {
      try {
        await fetch('/api/auth/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${authToken}` },
        });
      } catch {
        // Clear local state regardless of transient network error
      }
    }
    setAuthToken(null);
    setAuthUser(null);
  }, [authToken]);

  const loadPosterOverrides = useCallback(async () => {
    try {
      const response = await fetch('/api/posters');
      if (!response.ok) {
        return;
      }
      const data = await response.json();
      setCustomPosters(Array.isArray(data.customPosters) ? data.customPosters : []);
      setDeletedPosterIds(
        Array.isArray(data.deletedPosterIds) ? data.deletedPosterIds : []
      );
    } catch {
      // Keep bundled poster collection available even if API is unreachable
    }
  }, []);

  useEffect(() => {
    void loadPosterOverrides();
  }, [loadPosterOverrides]);

  const allPosters = useMemo(
    () => mergePosters(PROJECTS, customPosters, deletedPosterIds),
    [customPosters, deletedPosterIds]
  );

  const visibleProjects = useMemo(
    () => filterProjects(allPosters, activeFilter),
    [allPosters, activeFilter]
  );

  const dynamicMetrics = useMemo(
    () =>
      STUDIO_METRICS.map((metric, idx) =>
        idx === 0 ? { ...metric, value: String(allPosters.length) } : metric
      ),
    [allPosters.length]
  );

  const openInquiry = (service?: string) => {
    setInquiryService(service);
    setInquiryOpen(true);
  };

  const openProjectById = (id: string) => {
    const found = allPosters.find((p) => p.id === id);
    if (found) {
      setSelectedProject(found);
    }
  };

  const handleNavigateProject = (direction: 'prev' | 'next') => {
    if (!selectedProject) {
      return;
    }
    const pool = visibleProjects.length > 0 ? visibleProjects : allPosters;
    const target = getAdjacentProject(pool, selectedProject.id, direction);
    if (target) {
      setSelectedProject(target);
    }
  };

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(STUDIO_EMAIL);
    } catch {
      // Clipboard API may be restricted in sandboxed frames; provide visual feedback safely.
    }
    setEmailCopied(true);
    window.setTimeout(() => setEmailCopied(false), 2400);
  };

  const handleCopyPhone = async () => {
    try {
      await navigator.clipboard.writeText(STUDIO_PHONE);
    } catch {
      // Clipboard API may be restricted in sandboxed frames; provide visual feedback safely.
    }
    setPhoneCopied(true);
    window.setTimeout(() => setPhoneCopied(false), 2400);
  };

  const handleInquireFromLightbox = (discipline: string) => {
    setSelectedProject(null);
    openInquiry(discipline);
  };

  return (
    <div id="top" className="min-h-screen bg-[#090A0C] text-[#F4F5F7]">
      <LogoCursor />
      <Header
        user={authUser}
        onOpenAuth={() => setAuthOpen(true)}
        onOpenInquiry={() => openInquiry()}
        onOpenAdmin={() => setAdminOpen(true)}
      />

      <main>
        {/* Selected Posters Gallery — First Above-the-Fold Showcase */}
        <section
          id="work"
          className="relative overflow-hidden"
        >
          {/* Dual emerald green + crimson red atmospheric wash behind the orbiting poster stage */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[560px] bg-[radial-gradient(ellipse_50%_55%_at_18%_20%,rgba(22,163,74,0.2),transparent_70%),radial-gradient(ellipse_50%_55%_at_82%_20%,rgba(220,38,38,0.2),transparent_70%)]"
          />

          <div className="relative mx-auto max-w-[1240px] scroll-mt-20 px-6 pt-7 pb-14 md:px-10 md:pt-8 md:pb-16">
            <div>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <h1 className="font-display text-3xl font-semibold tracking-tight text-[#F4F5F7] md:text-4xl">
                    Dark Pro Posters
                  </h1>
                  <p className="mt-1.5 max-w-[58ch] text-sm text-[#B4BAC4] md:text-[15px]">
                    Moody character composites, seasonal hero drops, and Malayalam
                    promo posters. Stop, start, or click any poster fullscreen.
                  </p>
                </div>
              </div>

              {/* Controls Row: Category Filter (left) + View Mode Switcher (right) */}
              <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div
                  role="group"
                  aria-label="Filter posters by category"
                  className="flex flex-wrap items-center gap-1 rounded-lg border border-[#232730] bg-[#111317] p-1 self-start"
                >
                  {FILTER_OPTIONS.map((option) => {
                    const isActive = activeFilter === option;
                    const count = countProjectsByCategory(allPosters, option);
                    return (
                      <button
                        key={option}
                        type="button"
                        onClick={() => setActiveFilter(option)}
                        aria-pressed={isActive}
                        className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-all duration-150 cursor-pointer ${
                          isActive
                            ? 'bg-gradient-to-r from-[#16A34A] to-[#DC2626] text-white'
                            : 'text-[#B4BAC4] hover:text-[#F4F5F7]'
                        }`}
                      >
                        <span>{option}</span>
                        <span
                          className={`ml-1.5 font-mono text-[11px] tabular-nums ${
                            isActive ? 'text-white/85' : 'text-[#8B929E]'
                          }`}
                        >
                          {count}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div
                  role="group"
                  aria-label="Poster viewing layout"
                  className="inline-flex items-center gap-1 rounded-lg border border-[#232730] bg-[#111317] p-1 self-start"
                >
                  <button
                    type="button"
                    onClick={() => setViewMode('orbit')}
                    aria-pressed={viewMode === 'orbit'}
                    className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-all duration-150 cursor-pointer ${
                      viewMode === 'orbit'
                        ? 'bg-gradient-to-r from-[#13251A] to-[#261416] text-[#4ADE80]'
                        : 'text-[#8B929E] hover:text-[#F4F5F7]'
                    }`}
                  >
                    <Orbit className="h-3.5 w-3.5" />
                    <span>Orbit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('grid')}
                    aria-pressed={viewMode === 'grid'}
                    className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-all duration-150 cursor-pointer ${
                      viewMode === 'grid'
                        ? 'bg-gradient-to-r from-[#13251A] to-[#261416] text-[#F87171]'
                        : 'text-[#8B929E] hover:text-[#F4F5F7]'
                    }`}
                  >
                    <LayoutGrid className="h-3.5 w-3.5" />
                    <span>Grid</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('list')}
                    aria-pressed={viewMode === 'list'}
                    className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-all duration-150 cursor-pointer ${
                      viewMode === 'list'
                        ? 'bg-gradient-to-r from-[#13251A] to-[#261416] text-[#4ADE80]'
                        : 'text-[#8B929E] hover:text-[#F4F5F7]'
                    }`}
                  >
                    <List className="h-3.5 w-3.5" />
                    <span>Index</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="mt-5" data-testid="projects-container">
              {viewMode === 'orbit' && (
                <PosterOrbit
                  projects={visibleProjects}
                  onOpenFullscreen={(project) => setSelectedProject(project)}
                  onOrderSimilar={(category) => openInquiry(category)}
                />
              )}

              {viewMode === 'grid' && (
                <div
                  data-testid="projects-grid"
                  className="grid grid-cols-1 gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3"
                >
                  {visibleProjects.map((project) => (
                    <ProjectCard
                      key={project.id}
                      project={project}
                      onSelect={(selected) => setSelectedProject(selected)}
                    />
                  ))}

                  {activeFilter === 'All Posters' && (
                    <article className="flex flex-col">
                      <button
                        type="button"
                        onClick={() => openInquiry('Social & Promo Posters')}
                        className="group flex h-full w-full flex-col text-left cursor-pointer focus-visible:rounded-2xl"
                      >
                        <div className="flex aspect-[3/4] w-full flex-col justify-between rounded-2xl border border-dashed border-[#303642] bg-[#111317] p-8 transition-colors duration-200 group-hover:border-[#EF4444]/70 group-hover:bg-[#171316]">
                          <p className="font-mono text-xs text-[#8B929E]">
                            Commission Slot · Open
                          </p>

                          <div>
                            <p className="font-display text-3xl font-semibold tracking-tight text-[#F4F5F7] text-balance">
                              Your next poster starts here.
                            </p>
                            <p className="mt-3 text-sm leading-relaxed text-[#B4BAC4]">
                              Promotional drops, anime composites, or bilingual campaign
                              visuals delivered in 24–48 hours starting at ₹100.
                            </p>
                          </div>

                          <div className="flex items-center justify-between border-t border-[#232730] pt-4 text-sm font-medium text-[#4ADE80] group-hover:text-[#F87171] transition-colors">
                            <span>Order a custom poster</span>
                            <ArrowUpRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                          </div>
                        </div>
                      </button>
                    </article>
                  )}
                </div>
              )}

              {viewMode === 'list' && (
                <PosterIndexList
                  projects={visibleProjects}
                  onSelect={(selected) => setSelectedProject(selected)}
                />
              )}
            </div>
          </div>
        </section>

        {/* Subtle Marquee Section Divider */}
        <div
          className="marquee-container overflow-hidden border-y border-[#232730] bg-[#0E1014] py-3.5"
          aria-hidden="true"
        >
          <div className="marquee-track items-center gap-10 text-sm font-medium text-[#8B929E]">
            {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS, ...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map(
              (item, index) => (
                <span
                  key={`${item}-${index}`}
                  className="inline-flex items-center gap-10 whitespace-nowrap"
                >
                  <span>{item}</span>
                  <span
                    className={
                      index % 2 === 0 ? 'text-[#4ADE80]/70' : 'text-[#EF4444]/70'
                    }
                  >
                    ·
                  </span>
                </span>
              )
            )}
          </div>
        </div>

        {/* Designer Intro Split Section */}
        <section className="relative overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[560px] bg-[radial-gradient(ellipse_55%_55%_at_22%_25%,rgba(22,163,74,0.16),transparent_70%),radial-gradient(ellipse_55%_55%_at_78%_28%,rgba(220,38,38,0.18),transparent_70%)]"
          />

          <div className="relative mx-auto max-w-[1240px] px-6 py-16 md:px-10 md:py-20">
            <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-stretch lg:gap-12">
              {/* Left typographic column */}
              <div className="flex flex-col justify-between lg:col-span-5 lg:py-4">
                <div>
                  <p className="text-sm font-medium text-[#8B929E] tracking-wide">
                    Graphic Designer &amp; Poster Artist
                  </p>

                  <h2 className="mt-5 font-display text-[clamp(2.5rem,4.5vw,3.9rem)] font-semibold leading-[1.05] tracking-[-0.03em] text-[#F4F5F7] text-balance">
                    Bold posters and dark edits built to stop the scroll.
                  </h2>

                  <p className="mt-6 max-w-[48ch] text-base leading-[1.65] text-[#B4BAC4] md:text-[17px]">
                    I am Dark Pro—an independent graphic designer crafting moody
                    character composites, seasonal drops, and expressive Malayalam
                    &amp; English campaign posters.
                  </p>
                </div>

                <div className="mt-9 flex flex-wrap items-center gap-6">
                  <button
                    type="button"
                    onClick={() => openInquiry()}
                    className="inline-flex items-center justify-center rounded-md bg-gradient-to-r from-[#16A34A] to-[#DC2626] px-6 py-3 text-sm font-medium text-white whitespace-nowrap shrink-0 shadow-[0_0_24px_rgba(22,163,74,0.18),0_0_24px_rgba(220,38,38,0.18)] transition-all duration-150 hover:brightness-110 cursor-pointer"
                  >
                    Order a Poster
                  </button>
                  <a
                    href="#services"
                    className="group inline-flex items-center gap-2 py-2 text-sm font-medium text-[#F4F5F7] whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-[#F87171]"
                  >
                    <span>Explore Services</span>
                    <ArrowRight className="h-4 w-4 text-[#4ADE80] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-[#F87171]" />
                  </a>
                </div>
              </div>

              {/* Right staggered 3-poster showcase */}
              <div className="lg:col-span-7 flex items-center">
                <div className="grid w-full grid-cols-3 gap-3 sm:gap-4 items-end">
                  {HERO_POSTERS.map((poster, index) => (
                    <button
                      key={poster.id}
                      type="button"
                      onClick={() => openProjectById(poster.id)}
                      aria-label={`Open ${poster.id.replace(/-/g, ' ')} poster preview`}
                      className={`group relative overflow-hidden rounded-xl border border-[#232730] bg-[#111317] transition-all duration-200 hover:-translate-y-1 cursor-pointer ${
                        index === 1
                          ? 'aspect-[3/4] shadow-2xl shadow-black/70 -translate-y-3 sm:-translate-y-5 hover:border-[#EF4444]/70'
                          : index === 0
                            ? 'aspect-[3/4] shadow-xl shadow-black/60 hover:border-[#4ADE80]/70'
                            : 'aspect-[3/4] shadow-xl shadow-black/60 hover:border-[#EF4444]/70'
                      }`}
                    >
                      <img
                        src={poster.src}
                        alt={poster.alt}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover object-top transition-transform duration-300 ease-out group-hover:scale-[1.03]"
                      />
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Full-width 4-column studio metrics row directly below split */}
            <dl className="mt-12 grid grid-cols-2 gap-x-8 gap-y-6 border-t border-[#232730] pt-8 md:mt-16 md:grid-cols-4">
              {dynamicMetrics.map((metric, idx) => (
                <div key={metric.label}>
                  <dt
                    className={`font-display text-2xl font-semibold tracking-tight tabular-nums md:text-[28px] ${
                      idx % 2 === 0 ? 'text-[#4ADE80]' : 'text-[#F87171]'
                    }`}
                  >
                    {metric.value}
                  </dt>
                  <dd className="mt-1 text-sm font-medium text-[#F4F5F7]">
                    {metric.label}
                  </dd>
                  <dd className="mt-0.5 text-xs text-[#8B929E]">{metric.detail}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        {/* Services & Pricing — Editorial Hairline Rows */}
        <section
          id="services"
          className="border-t border-[#232730] bg-[#0E1014]"
        >
          <div className="mx-auto max-w-[1240px] scroll-mt-20 px-6 py-20 md:px-10 md:py-24">
            <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
              <div className="lg:col-span-4">
                <h2 className="font-display text-3xl font-semibold tracking-tight text-[#F4F5F7] md:text-4xl">
                  Services
                </h2>
                <p className="mt-3 max-w-[38ch] text-[15px] leading-relaxed text-[#B4BAC4]">
                  Direct graphic design commissions with fast turnarounds, sharp
                  contrast, and honest rates.
                </p>
                <button
                  type="button"
                  onClick={() => openInquiry()}
                  className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-[#F87171] hover:text-[#4ADE80] transition-colors duration-150 cursor-pointer"
                >
                  <span>Start a poster request</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>

              <div className="lg:col-span-8 divide-y divide-[#232730] border-t border-b border-[#232730]">
                {SERVICES.map((service) => {
                  const isExpanded = expandedServiceId === service.id;
                  return (
                    <div key={service.id}>
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedServiceId(isExpanded ? '' : service.id)
                        }
                        aria-expanded={isExpanded}
                        aria-controls={`service-panel-${service.id}`}
                        className="flex w-full items-center justify-between gap-6 py-6 text-left transition-colors duration-150 hover:text-[#4ADE80] cursor-pointer"
                      >
                        <div className="flex items-baseline gap-4 min-w-0">
                          <span className="font-mono text-sm text-[#8B929E] tabular-nums shrink-0">
                            {service.index}
                          </span>
                          <span className="font-display text-xl font-semibold tracking-tight text-[#F4F5F7] md:text-2xl">
                            {service.title}
                          </span>
                        </div>

                        <div className="flex items-center gap-6 shrink-0">
                          <span className="hidden sm:inline text-sm text-[#8B929E] tabular-nums">
                            {service.investment}
                          </span>
                          <ChevronDown
                            className={`h-5 w-5 text-[#B4BAC4] transition-transform duration-200 ${
                              isExpanded ? 'rotate-180' : ''
                            }`}
                          />
                        </div>
                      </button>

                      {isExpanded && (
                        <div
                          id={`service-panel-${service.id}`}
                          className="pb-8 pl-0 sm:pl-11 pr-2"
                        >
                          <p className="max-w-[60ch] text-[15px] leading-relaxed text-[#B4BAC4]">
                            {service.summary}
                          </p>

                          <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-12">
                            <div className="sm:col-span-7">
                              <p className="text-xs font-medium text-[#8B929E]">
                                Typical Deliverables
                              </p>
                              <ul className="mt-2.5 space-y-1.5 text-sm text-[#F4F5F7]">
                                  {service.deliverables.map((item, idx) => (
                                  <li key={item} className="flex items-baseline gap-2.5">
                                    <span
                                      className={idx % 2 === 0 ? 'text-[#4ADE80]' : 'text-[#EF4444]'}
                                      aria-hidden="true"
                                    >
                                      —
                                    </span>
                                    <span>{item}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>

                            <div className="sm:col-span-5 space-y-4">
                              <div>
                                <p className="text-xs font-medium text-[#8B929E]">
                                  Typical Turnaround
                                </p>
                                <p className="mt-1 text-sm font-medium text-[#F4F5F7] tabular-nums">
                                  {service.timeline}
                                </p>
                              </div>
                              <div>
                                <p className="text-xs font-medium text-[#8B929E]">
                                  Best Suited For
                                </p>
                                <p className="mt-1 text-sm text-[#B4BAC4]">
                                  {service.bestFor}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => openInquiry(service.title)}
                                className="inline-flex items-center gap-1.5 text-sm font-medium text-[#4ADE80] hover:text-[#F87171] transition-colors cursor-pointer"
                              >
                                <span>Order this service</span>
                                <ArrowRight className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* About Me — Dark Pro */}
        <section
          id="about"
          className="border-t border-[#232730] bg-[#090A0C]"
        >
          <div className="mx-auto max-w-[1240px] scroll-mt-20 px-6 py-20 md:px-10 md:py-24">
            <div className="grid grid-cols-1 gap-14 lg:grid-cols-12">
              <div className="lg:col-span-6 space-y-10">
                <div>
                  <div className="flex items-center gap-4">
                    <span className="inline-flex rounded-full bg-gradient-to-br from-[#4ADE80] via-[#1F242E] to-[#EF4444] p-[2.5px] shadow-[0_0_24px_rgba(34,197,94,0.2),0_0_24px_rgba(239,68,68,0.2)]">
                      <DarkProAvatar className="h-20 w-20 sm:h-24 sm:w-24 border-0" />
                    </span>
                    <div>
                      <h2 className="font-display text-3xl font-semibold tracking-tight text-[#F4F5F7] md:text-4xl">
                        About Dark Pro
                      </h2>
                      <p className="mt-1 text-xs font-medium tracking-widest uppercase text-[#8B929E]">
                        Make Creative · {STUDIO_PRONOUNS} · Kerala, IN
                      </p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1">
                        <a
                          href={STUDIO_INSTAGRAM_URL}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#F87171] hover:text-[#4ADE80] transition-colors"
                        >
                          <Instagram className="h-3.5 w-3.5" />
                          <span>{STUDIO_INSTAGRAM}</span>
                        </a>
                        <a
                          href={STUDIO_PINTEREST_URL}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4ADE80] hover:text-[#F87171] transition-colors"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          <span>{STUDIO_PINTEREST_NAME} ({STUDIO_PINTEREST_ID})</span>
                        </a>
                      </div>
                    </div>
                  </div>
                  <p className="mt-5 max-w-[60ch] text-[15px] leading-[1.7] text-[#B4BAC4]">
                    I am Dark Pro, a graphic designer passionate about dark moody
                    aesthetics, sharp character cutouts, and typography that commands
                    instant attention. From deep emerald seasonal edits to bold
                    Malayalam promo posters, every design focuses on high contrast,
                    clean hierarchy, and unmistakable attitude.
                  </p>
                </div>

                <div>
                  <h3 className="font-display text-base font-semibold text-[#F4F5F7]">
                    What I Design
                  </h3>
                  <div className="mt-4 grid grid-cols-2 gap-x-8 gap-y-2.5 border-t border-[#232730] pt-4 text-sm text-[#B4BAC4]">
                    {CLIENT_LIST.map((item) => (
                      <span key={item}>{item}</span>
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="font-display text-base font-semibold text-[#F4F5F7]">
                    Tools &amp; Output
                  </h3>
                  <ul className="mt-3 divide-y divide-[#232730] border-t border-b border-[#232730]">
                    {TOOL_LIST.map((item) => (
                      <li
                        key={item.tool}
                        className="flex flex-col gap-0.5 py-3 text-sm sm:flex-row sm:items-baseline sm:justify-between sm:gap-4"
                      >
                        <span className="font-medium text-[#F4F5F7]">{item.tool}</span>
                        <span className="text-xs text-[#8B929E]">{item.focus}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="lg:col-span-6 flex flex-col justify-between gap-10 lg:pl-8">
                {TESTIMONIALS.map((testimonial) => (
                  <figure
                    key={testimonial.id}
                    className="border-t border-[#232730] pt-8 first:border-t-0 first:pt-0 lg:first:border-t lg:first:pt-8"
                  >
                    <blockquote className="text-lg leading-[1.6] text-[#F4F5F7] font-normal">
                      “{testimonial.quote}”
                    </blockquote>
                    <figcaption className="mt-6 flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
                      <div>
                        <p className="text-sm font-semibold text-[#F4F5F7]">
                          {testimonial.author}
                        </p>
                        <p className="text-xs text-[#8B929E]">
                          {testimonial.role} · {testimonial.company}
                        </p>
                      </div>
                      <p
                        className={`text-xs font-medium ${
                          testimonial.id === 'poster-craft-note'
                            ? 'text-[#4ADE80]'
                            : 'text-[#F87171]'
                        }`}
                      >
                        {testimonial.outcome}
                      </p>
                    </figcaption>
                  </figure>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Process Notes */}
        <section
          id="journal"
          className="border-t border-[#232730] bg-[#0E1014]"
        >
          <div className="mx-auto max-w-[1240px] scroll-mt-20 px-6 py-20 md:px-10 md:py-24">
            <div>
              <h2 className="font-display text-3xl font-semibold tracking-tight text-[#F4F5F7] md:text-4xl">
                Process Notes
              </h2>
              <p className="mt-2 text-[15px] text-[#B4BAC4]">
                Quick breakdowns behind the dark lighting, color moods, and bilingual
                lettering inside these posters.
              </p>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-8 border-t border-[#232730] pt-8 md:grid-cols-3">
              {JOURNAL_ENTRIES.map((entry) => (
                <article key={entry.id} className="flex flex-col justify-between">
                  <div>
                    <p className="text-xs text-[#8B929E]">
                      {entry.topic} · {entry.date} · {entry.readTime}
                    </p>
                    <h3 className="mt-2.5 font-display text-xl font-semibold tracking-tight text-[#F4F5F7] text-balance">
                      <button
                        type="button"
                        onClick={() => setActiveJournal(entry)}
                        className="text-left transition-colors duration-150 hover:text-[#F87171] cursor-pointer"
                      >
                        {entry.title}
                      </button>
                    </h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-[#B4BAC4]">
                      {entry.excerpt}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setActiveJournal(entry)}
                    className="mt-5 inline-flex items-center gap-1.5 self-start text-sm font-medium text-[#4ADE80] transition-colors duration-150 hover:text-[#F87171] cursor-pointer"
                  >
                    <span>Read note</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </article>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* Closing CTA & Quiet Footer */}
      <footer className="relative overflow-hidden border-t border-[#232730] bg-[#090A0C]">
        <div
          aria-hidden="true"
          className="h-[1px] w-full bg-gradient-to-r from-[#22C55E]/50 via-[#232730] to-[#EF4444]/50"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[360px] bg-[radial-gradient(ellipse_50%_60%_at_18%_95%,rgba(22,163,74,0.12),transparent_70%),radial-gradient(ellipse_50%_60%_at_82%_95%,rgba(220,38,38,0.12),transparent_70%)]"
        />
        <div className="relative mx-auto max-w-[1240px] px-6 py-20 md:px-10 md:py-24">
          <div className="flex flex-col gap-8">
            <div>
              <div className="flex items-center gap-3">
                <span className="inline-flex rounded-full bg-gradient-to-br from-[#4ADE80] via-[#1F242E] to-[#EF4444] p-[1.5px]">
                  <DarkProAvatar className="h-11 w-11 border-0" />
                </span>
                <p className="text-sm text-[#8B929E]">
                  Custom posters · Starting at ₹100
                </p>
              </div>
              <h2 className="mt-4 font-display text-[clamp(2rem,3.6vw,3rem)] font-semibold leading-[1.1] tracking-tight text-[#F4F5F7] max-w-2xl text-balance">
                Ready for a poster that stands out in the dark?
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => openInquiry()}
                className="inline-flex items-center justify-center rounded-md bg-gradient-to-r from-[#16A34A] to-[#DC2626] px-6 py-3 text-sm font-medium text-white whitespace-nowrap shrink-0 shadow-[0_0_24px_rgba(22,163,74,0.18),0_0_24px_rgba(220,38,38,0.18)] transition-all duration-150 hover:brightness-110 cursor-pointer"
              >
                Order a Poster
              </button>
              <div className="inline-flex items-center overflow-hidden rounded-md border border-[#2C313C] bg-[#111317] transition-colors hover:border-[#4ADE80]/60">
                <a
                  href={`mailto:${STUDIO_EMAIL}`}
                  className="inline-flex items-center gap-2 px-4 py-3 text-sm font-medium text-[#F4F5F7] whitespace-nowrap transition-colors duration-150 hover:bg-[#16191F]"
                >
                  <Mail className="h-4 w-4 text-[#4ADE80]" />
                  <span>{STUDIO_EMAIL}</span>
                </a>
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  aria-label="Copy email address"
                  className="border-l border-[#2C313C] px-3 py-3 text-[#8B929E] hover:bg-[#16191F] hover:text-[#4ADE80] cursor-pointer"
                >
                  {emailCopied ? (
                    <Check className="h-4 w-4 text-[#4ADE80]" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                </button>
              </div>
              <div className="inline-flex items-center overflow-hidden rounded-md border border-[#2C313C] bg-[#111317] transition-colors hover:border-[#EF4444]/60">
                <a
                  href={STUDIO_PHONE_HREF}
                  className="inline-flex items-center gap-2 px-4 py-3 text-sm font-medium text-[#F4F5F7] whitespace-nowrap transition-colors duration-150 hover:bg-[#16191F] tabular-nums"
                >
                  <Phone className="h-4 w-4 text-[#F87171]" />
                  <span>{STUDIO_PHONE}</span>
                </a>
                <button
                  type="button"
                  onClick={handleCopyPhone}
                  aria-label="Copy phone number"
                  className="border-l border-[#2C313C] px-3 py-3 text-[#8B929E] hover:bg-[#16191F] hover:text-[#F87171] cursor-pointer"
                >
                  {phoneCopied ? (
                    <Check className="h-4 w-4 text-[#4ADE80]" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                </button>
              </div>
              <a
                href={STUDIO_INSTAGRAM_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-md border border-[#2C313C] bg-[#111317] px-4 py-3 text-sm font-medium text-[#F4F5F7] whitespace-nowrap transition-colors duration-150 hover:border-[#EF4444] hover:bg-[#191316]"
              >
                <Instagram className="h-4 w-4 text-[#F87171]" />
                <span>{STUDIO_INSTAGRAM}</span>
              </a>
              <a
                href={STUDIO_PINTEREST_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-md border border-[#2C313C] bg-[#111317] px-4 py-3 text-sm font-medium text-[#F4F5F7] whitespace-nowrap transition-colors duration-150 hover:border-[#4ADE80] hover:bg-[#131D16]"
              >
                <ExternalLink className="h-4 w-4 text-[#4ADE80]" />
                <span>Pinterest · {STUDIO_PINTEREST_ID}</span>
              </a>
            </div>
          </div>

          <div className="mt-16 flex flex-col gap-4 border-t border-[#232730] pt-8 text-xs text-[#8B929E] sm:flex-row sm:items-center sm:justify-between">
            <p>
              © 2026 Dark Pro ({STUDIO_PRONOUNS}) · {STUDIO_PINTEREST_NAME} · {STUDIO_EMAIL} · {STUDIO_PHONE} ·{' '}
              <a
                href={STUDIO_INSTAGRAM_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#F87171] transition-colors"
              >
                {STUDIO_INSTAGRAM}
              </a>{' '}
              ·{' '}
              <a
                href={STUDIO_PINTEREST_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#4ADE80] transition-colors"
              >
                {STUDIO_PINTEREST_ID}
              </a>
            </p>
            <div className="flex flex-wrap items-center gap-6">
              <a
                href="#work"
                className="hover:text-[#F4F5F7] transition-colors duration-150"
              >
                Posters
              </a>
              <a
                href="#services"
                className="hover:text-[#F4F5F7] transition-colors duration-150"
              >
                Services
              </a>
              <a
                href="#about"
                className="hover:text-[#F4F5F7] transition-colors duration-150"
              >
                About
              </a>
              <a
                href="#journal"
                className="hover:text-[#F4F5F7] transition-colors duration-150"
              >
                Notes
              </a>
              <button
                type="button"
                onClick={() => setAdminOpen(true)}
                className="inline-flex items-center gap-1.5 text-[#8B929E] hover:text-[#4ADE80] transition-colors duration-150 cursor-pointer"
              >
                <Lock className="h-3 w-3" />
                <span>Admin</span>
              </button>
            </div>
          </div>
        </div>
      </footer>

      <ProjectLightbox
        project={selectedProject}
        allProjects={visibleProjects.length > 0 ? visibleProjects : allPosters}
        onSelectProject={(project) => setSelectedProject(project)}
        onClose={() => setSelectedProject(null)}
        onNavigate={handleNavigateProject}
        onInquireSimilar={handleInquireFromLightbox}
      />

      <InquiryModal
        isOpen={inquiryOpen}
        initialService={inquiryService}
        user={authUser}
        userToken={authToken}
        onOpenAuth={() => setAuthOpen(true)}
        onClose={() => setInquiryOpen(false)}
      />

      <AuthModal
        isOpen={authOpen}
        user={authUser}
        token={authToken}
        onClose={() => setAuthOpen(false)}
        onAuthenticated={(token, user) => {
          setAuthToken(token);
          setAuthUser(user);
        }}
        onLogout={() => {
          void handleLogout();
        }}
        onOrderPoster={() => openInquiry()}
      />

      <JournalModal
        entry={activeJournal}
        onClose={() => setActiveJournal(null)}
      />

      <AdminModal
        isOpen={adminOpen}
        posters={allPosters}
        hiddenCount={deletedPosterIds.length}
        onClose={() => setAdminOpen(false)}
        onPostersChanged={() => {
          void loadPosterOverrides();
        }}
      />
    </div>
  );
}
