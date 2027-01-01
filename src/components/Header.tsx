import { useState } from 'react';
import { Lock, Menu, User, X } from 'lucide-react';
import { DarkProAvatar } from './DarkProAvatar';
import type { CustomerUser } from './AuthModal';

interface HeaderProps {
  user: CustomerUser | null;
  onOpenAuth: () => void;
  onOpenInquiry: () => void;
  onOpenAdmin: () => void;
}

const NAV_LINKS = [
  { href: '#work', label: 'Posters' },
  { href: '#services', label: 'Services' },
  { href: '#about', label: 'About' },
  { href: '#journal', label: 'Notes' },
];

export function Header({ user, onOpenAuth, onOpenInquiry, onOpenAdmin }: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 bg-[#090A0C]/92 backdrop-blur-md">
      <div className="mx-auto grid h-[72px] max-w-[1240px] grid-cols-[1fr_auto_1fr] items-center gap-4 px-6 md:px-10">
        {/* Zone 1 (Left): Nav links on desktop, Admin shortcut on mobile */}
        <div className="flex items-center justify-self-start">
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-[#B4BAC4]"
          >
            {NAV_LINKS.map((link, idx) => (
              <a
                key={link.href}
                href={link.href}
                className={`whitespace-nowrap shrink-0 py-1 transition-colors duration-150 hover:text-[#F4F5F7] relative after:absolute after:bottom-0 after:left-0 after:h-[2px] after:w-0 after:transition-all after:duration-150 hover:after:w-full ${
                  idx % 2 === 0
                    ? 'after:bg-[#4ADE80]'
                    : 'after:bg-[#EF4444]'
                }`}
              >
                {link.label}
              </a>
            ))}
          </nav>
          <button
            type="button"
            onClick={onOpenAdmin}
            aria-label="Open admin panel mobile"
            className="inline-flex md:hidden items-center gap-1.5 rounded-md px-2 py-2 text-xs font-medium text-[#B4BAC4] hover:text-[#F87171] cursor-pointer"
          >
            <Lock className="h-4 w-4" />
            <span className="sr-only">Admin</span>
          </button>
        </div>

        {/* Zone 2 (Center): Centered Dark Pro logo emblem + wordmark */}
        <a
          href="#top"
          className="group inline-flex items-center justify-center gap-2.5 justify-self-center font-display text-lg font-semibold tracking-tight text-[#F4F5F7] whitespace-nowrap shrink-0"
        >
          <span className="inline-flex rounded-full bg-gradient-to-br from-[#4ADE80] via-[#1F242E] to-[#EF4444] p-[2px] shadow-[0_0_18px_rgba(34,197,94,0.22),0_0_18px_rgba(239,68,68,0.22)] transition-transform duration-200 group-hover:scale-105">
            <DarkProAvatar className="h-10 w-10 border-0" />
          </span>
          <span className="hidden sm:inline text-[#F4F5F7]">
            Dark Pro
          </span>
        </a>

        {/* Zone 3 (Right): Sign In / Account + Order a Poster + compact Admin icon */}
        <div className="flex items-center gap-2.5 justify-self-end shrink-0">
          <button
            type="button"
            onClick={onOpenAuth}
            aria-label={user ? 'Open account and orders' : 'Sign in or create account'}
            className="hidden md:inline-flex items-center gap-1.5 rounded-md border border-[#2C313C] bg-[#111317] px-3 py-2 text-xs font-medium text-[#F4F5F7] whitespace-nowrap shrink-0 transition-colors duration-150 hover:border-[#4ADE80]/70 hover:text-[#4ADE80] cursor-pointer"
          >
            <User className="h-3.5 w-3.5 text-[#4ADE80]" />
            <span>{user ? user.name.split(' ')[0] : 'Sign In'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenInquiry}
            className="hidden md:inline-flex items-center justify-center rounded-md bg-gradient-to-r from-[#16A34A] to-[#DC2626] px-4 py-2 text-xs font-medium text-white whitespace-nowrap shrink-0 shadow-[0_0_20px_rgba(22,163,74,0.18),0_0_20px_rgba(220,38,38,0.18)] transition-all duration-150 hover:brightness-110 cursor-pointer"
          >
            Order a Poster
          </button>

          <button
            type="button"
            onClick={onOpenAdmin}
            aria-label="Open admin panel"
            title="Admin Panel"
            className="hidden md:inline-flex h-9 w-9 items-center justify-center rounded-md text-[#8B929E] shrink-0 transition-colors duration-150 hover:bg-[#16191F] hover:text-[#F87171] cursor-pointer"
          >
            <Lock className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((open) => !open)}
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex md:hidden h-10 w-10 items-center justify-center rounded-md text-[#F4F5F7] hover:bg-[#16191F] cursor-pointer"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Crisp emerald-to-crimson header bottom hairline */}
      <div
        aria-hidden="true"
        className="h-[1px] w-full bg-gradient-to-r from-[#22C55E]/55 via-[#2C313C] to-[#EF4444]/55"
      />

      {mobileMenuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden border-b border-[#232730] bg-[#090A0C] px-6 py-4"
        >
          <div className="flex flex-col gap-1">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className="py-3 text-base font-medium text-[#F4F5F7] border-b border-[#232730] last:border-b-0"
              >
                {link.label}
              </a>
            ))}
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenAuth();
              }}
              className="inline-flex items-center gap-2 py-3 text-base font-medium text-[#4ADE80] border-b border-[#232730] cursor-pointer text-left"
            >
              <User className="h-4 w-4" />
              <span>{user ? `${user.name} (Orders / Log Out)` : 'Sign In / Sign Up'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenAdmin();
              }}
              className="inline-flex items-center gap-2 py-3 text-base font-medium text-[#B4BAC4] hover:text-[#F87171] border-b border-[#232730] cursor-pointer text-left"
            >
              <Lock className="h-4 w-4" />
              <span>Admin</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenInquiry();
              }}
              className="mt-4 w-full rounded-md bg-gradient-to-r from-[#16A34A] to-[#DC2626] px-4 py-3 text-sm font-medium text-white hover:brightness-110 cursor-pointer"
            >
              Order a Poster
            </button>
          </div>
        </nav>
      )}
    </header>
  );
}
