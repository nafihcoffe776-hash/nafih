import { useCallback, useEffect, useState } from 'react';
import { LogOut, Package, Plus, UserCheck, X } from 'lucide-react';
import { DarkProAvatar } from './DarkProAvatar';

export interface CustomerUser {
  id: string;
  name: string;
  email: string;
}

interface CustomerOrder {
  reference: string;
  service: string;
  budget: string;
  brief: string;
  status: 'new' | 'in-progress' | 'done';
  submittedAt: string;
}

interface AuthModalProps {
  isOpen: boolean;
  user: CustomerUser | null;
  token: string | null;
  onClose: () => void;
  onAuthenticated: (token: string, user: CustomerUser) => void;
  onLogout: () => void;
  onOrderPoster: () => void;
}

const STATUS_BADGE: Record<CustomerOrder['status'], { label: string; cls: string }> = {
  new: { label: 'New', cls: 'border-[#4ADE80]/40 bg-[#13251A] text-[#4ADE80]' },
  'in-progress': { label: 'In Progress', cls: 'border-[#F59E0B]/40 bg-[#251E10] text-[#FBBF24]' },
  done: { label: 'Done', cls: 'border-[#EF4444]/40 bg-[#261416] text-[#F87171]' },
};

export function AuthModal({
  isOpen,
  user,
  token,
  onClose,
  onAuthenticated,
  onLogout,
  onOrderPoster,
}: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const [orders, setOrders] = useState<CustomerOrder[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);

  const loadMyOrders = useCallback(async (bearer: string) => {
    setLoadingOrders(true);
    try {
      const res = await fetch('/api/my-orders', {
        headers: { Authorization: `Bearer ${bearer}` },
      });
      if (res.status === 401) {
        onLogout();
        return;
      }
      const data = await res.json();
      setOrders(Array.isArray(data.orders) ? data.orders : []);
    } catch {
      setOrders([]);
    } finally {
      setLoadingOrders(false);
    }
  }, [onLogout]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    setError('');
    if (user && token) {
      void loadMyOrders(token);
    }
  }, [isOpen, user, token, loadMyOrders]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKey);
    };
  }, [isOpen, onClose]);

  if (!isOpen) {
    return null;
  }

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');

    const cleanEmail = email.trim();
    if (!cleanEmail || !password.trim()) {
      setError('Please enter your email and password.');
      return;
    }
    if (mode === 'signup') {
      if (name.trim().length < 2) {
        setError('Please enter your name.');
        return;
      }
      if (password.trim().length < 6) {
        setError('Password must be at least 6 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
    }

    setBusy(true);
    try {
      const endpoint = mode === 'signup' ? '/api/auth/signup' : '/api/auth/login';
      const payload =
        mode === 'signup'
          ? { name: name.trim(), email: cleanEmail, password }
          : { email: cleanEmail, password };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || !data.token || !data.user) {
        setError(data.error || 'Could not sign in. Please try again.');
        return;
      }

      onAuthenticated(data.token, data.user as CustomerUser);
      setPassword('');
      setConfirmPassword('');
      setName('');
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 md:p-6 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[90vh] w-full max-w-md flex-col overflow-hidden rounded-2xl border border-[#232730] bg-[#111317] text-[#F4F5F7] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 border-b border-[#232730] px-6 py-5">
          <div className="flex items-center gap-3">
            <span className="inline-flex rounded-full bg-gradient-to-br from-[#4ADE80] via-[#1F242E] to-[#EF4444] p-[1.5px]">
              <DarkProAvatar className="h-9 w-9 border-0" />
            </span>
            <div>
              <h2 id="auth-modal-title" className="font-display text-lg font-semibold text-[#F4F5F7]">
                {user ? 'Your Account' : mode === 'signup' ? 'Create Account' : 'Sign In'}
              </h2>
              <p className="text-xs text-[#8B929E]">
                {user ? user.email : 'Order posters & track your requests'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close account dialog"
            className="inline-flex h-9 w-9 items-center justify-center rounded-md text-[#B4BAC4] hover:bg-[#16191F] hover:text-[#F4F5F7] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="overflow-y-auto px-6 py-6">
          {user ? (
            <div className="space-y-5">
              <div className="flex items-center justify-between gap-3 rounded-xl border border-[#232730] bg-[#0B0D10] p-4">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#16A34A] to-[#DC2626] text-sm font-semibold text-white">
                    {user.name.slice(0, 1).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#F4F5F7]">{user.name}</p>
                    <p className="inline-flex items-center gap-1 text-xs text-[#4ADE80]">
                      <UserCheck className="h-3.5 w-3.5" />
                      <span>Signed in</span>
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onLogout}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#2C313C] bg-[#16191F] px-3 py-2 text-xs font-medium text-[#F87171] hover:border-[#EF4444]/60 hover:bg-[#231416] cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Log Out</span>
                </button>
              </div>

              <div>
                <div className="flex items-center justify-between gap-3">
                  <h3 className="inline-flex items-center gap-2 font-display text-sm font-semibold text-[#F4F5F7]">
                    <Package className="h-4 w-4 text-[#4ADE80]" />
                    <span>My Poster Orders ({orders.length})</span>
                  </h3>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOrderPoster();
                    }}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#4ADE80] hover:text-[#F87171] cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>New Order</span>
                  </button>
                </div>

                {loadingOrders ? (
                  <p className="mt-4 text-xs text-[#8B929E]">Loading your orders…</p>
                ) : orders.length === 0 ? (
                  <div className="mt-3 rounded-xl border border-dashed border-[#2C313C] bg-[#0B0D10] p-5 text-center">
                    <p className="text-sm text-[#B4BAC4]">No poster orders yet.</p>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOrderPoster();
                      }}
                      className="mt-3 inline-flex items-center justify-center rounded-md bg-gradient-to-r from-[#16A34A] to-[#DC2626] px-4 py-2 text-xs font-medium text-white hover:brightness-110 cursor-pointer"
                    >
                      Order Your First Poster
                    </button>
                  </div>
                ) : (
                  <div className="mt-3 space-y-3">
                    {orders.map((order) => {
                      const badge = STATUS_BADGE[order.status] ?? STATUS_BADGE.new;
                      return (
                        <div
                          key={order.reference}
                          className="rounded-xl border border-[#232730] bg-[#0B0D10] p-4"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <p className="font-mono text-xs text-[#8B929E]">{order.reference}</p>
                              <p className="mt-0.5 text-sm font-semibold text-[#F4F5F7]">
                                {order.service}
                              </p>
                            </div>
                            <span
                              className={`rounded-md border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap ${badge.cls}`}
                            >
                              {badge.label}
                            </span>
                          </div>
                          <p className="mt-2 line-clamp-2 text-xs text-[#B4BAC4]">{order.brief}</p>
                          <p className="mt-2 text-[11px] text-[#8B929E]">
                            {order.budget} · {order.submittedAt}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div>
              {/* Mode switcher tabs */}
              <div
                role="tablist"
                aria-label="Account authentication mode"
                className="grid grid-cols-2 gap-1 rounded-lg border border-[#232730] bg-[#0B0D10] p-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'login'}
                  onClick={() => {
                    setMode('login');
                    setError('');
                  }}
                  className={`rounded-md py-2 text-xs font-medium transition-colors cursor-pointer ${
                    mode === 'login'
                      ? 'bg-gradient-to-r from-[#13251A] to-[#261416] text-[#F4F5F7]'
                      : 'text-[#8B929E] hover:text-[#F4F5F7]'
                  }`}
                >
                  Log In
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'signup'}
                  onClick={() => {
                    setMode('signup');
                    setError('');
                  }}
                  className={`rounded-md py-2 text-xs font-medium transition-colors cursor-pointer ${
                    mode === 'signup'
                      ? 'bg-gradient-to-r from-[#13251A] to-[#261416] text-[#F4F5F7]'
                      : 'text-[#8B929E] hover:text-[#F4F5F7]'
                  }`}
                >
                  Sign Up
                </button>
              </div>

              <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
                {mode === 'signup' && (
                  <div>
                    <label htmlFor="auth-name" className="block text-sm font-medium text-[#F4F5F7]">
                      Full name
                    </label>
                    <input
                      id="auth-name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Your name"
                      autoComplete="name"
                      className="mt-1.5 w-full rounded-md border border-[#2C313C] bg-[#090A0C] px-3.5 py-2.5 text-sm text-[#F4F5F7] placeholder:text-[#6B7280] focus:border-[#4ADE80] focus:outline-none"
                    />
                  </div>
                )}

                <div>
                  <label htmlFor="auth-email" className="block text-sm font-medium text-[#F4F5F7]">
                    Email address
                  </label>
                  <input
                    id="auth-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    autoComplete="email"
                    className="mt-1.5 w-full rounded-md border border-[#2C313C] bg-[#090A0C] px-3.5 py-2.5 text-sm text-[#F4F5F7] placeholder:text-[#6B7280] focus:border-[#4ADE80] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="auth-password" className="block text-sm font-medium text-[#F4F5F7]">
                    Password
                  </label>
                  <input
                    id="auth-password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={mode === 'signup' ? 'At least 6 characters' : 'Enter password'}
                    autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                    className="mt-1.5 w-full rounded-md border border-[#2C313C] bg-[#090A0C] px-3.5 py-2.5 text-sm text-[#F4F5F7] placeholder:text-[#6B7280] focus:border-[#EF4444] focus:outline-none"
                  />
                </div>

                {mode === 'signup' && (
                  <div>
                    <label htmlFor="auth-confirm" className="block text-sm font-medium text-[#F4F5F7]">
                      Confirm password
                    </label>
                    <input
                      id="auth-confirm"
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Repeat password"
                      autoComplete="new-password"
                      className="mt-1.5 w-full rounded-md border border-[#2C313C] bg-[#090A0C] px-3.5 py-2.5 text-sm text-[#F4F5F7] placeholder:text-[#6B7280] focus:border-[#EF4444] focus:outline-none"
                    />
                  </div>
                )}

                {error && (
                  <p className="text-xs text-[#F87171]" role="alert">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full rounded-md bg-gradient-to-r from-[#16A34A] to-[#DC2626] px-4 py-2.5 text-sm font-medium text-white transition-all hover:brightness-110 disabled:opacity-60 cursor-pointer"
                >
                  {busy
                    ? 'Please wait…'
                    : mode === 'signup'
                      ? 'Create Account'
                      : 'Log In'}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
