import { useCallback, useEffect, useState } from 'react';
import {
  Check,
  ExternalLink,
  ImagePlus,
  Instagram,
  Lock,
  LogOut,
  Mail,
  Phone,
  RotateCcw,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import {
  STUDIO_EMAIL,
  STUDIO_INSTAGRAM,
  STUDIO_INSTAGRAM_URL,
  STUDIO_PHONE,
  STUDIO_PHONE_HREF,
  STUDIO_PINTEREST_ID,
  STUDIO_PINTEREST_NAME,
  STUDIO_PINTEREST_URL,
  STUDIO_PRONOUNS,
  type Project,
  type ProjectCategory,
} from '../data/studioData';
import { isSafeImageUrl } from '../utils/portfolio';
import { DarkProAvatar } from './DarkProAvatar';

type AdminMode = 'loading' | 'setup' | 'claimed' | 'env';
type AdminTab = 'orders' | 'posters' | 'contact';
type InquiryStatus = 'new' | 'in-progress' | 'done';

interface AdminInquiry {
  reference: string;
  name: string;
  email: string;
  company: string;
  service: string;
  budget: string;
  brief: string;
  status: InquiryStatus;
  submittedAt: string;
}

interface AdminModalProps {
  isOpen: boolean;
  posters: Project[];
  hiddenCount: number;
  onClose: () => void;
  onPostersChanged: () => void;
}

const CATEGORIES: ProjectCategory[] = ['Promotional', 'Seasonal', 'Character Art'];
const STATUS_LABELS: Record<InquiryStatus, string> = {
  new: 'New',
  'in-progress': 'In Progress',
  done: 'Done',
};

export function AdminModal({
  isOpen,
  posters,
  hiddenCount,
  onClose,
  onPostersChanged,
}: AdminModalProps) {
  const [mode, setMode] = useState<AdminMode>('loading');
  // Session token stays strictly in React memory — never persisted to localStorage/sessionStorage
  const [token, setToken] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<AdminTab>('orders');

  // Auth form state
  const [adminEmail, setAdminEmail] = useState(STUDIO_EMAIL);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  // Dashboard data
  const [inquiries, setInquiries] = useState<AdminInquiry[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // New poster form state
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState<ProjectCategory>('Promotional');
  const [newYear, setNewYear] = useState('2026');
  const [newAccent, setNewAccent] = useState('#4ADE80');
  const [newSummary, setNewSummary] = useState('');
  const [newFit, setNewFit] = useState<'cover' | 'contain'>('cover');
  const [newImageUrl, setNewImageUrl] = useState('');
  const [newImageBase64, setNewImageBase64] = useState('');
  const [newImageName, setNewImageName] = useState('');
  const [addingPoster, setAddingPoster] = useState(false);

  // Change password state
  const [currentPassword, setCurrentPassword] = useState('');
  const [nextPassword, setNextPassword] = useState('');
  const [confirmNextPassword, setConfirmNextPassword] = useState('');
  const [changingPass, setChangingPass] = useState(false);

  const authHeaders = useCallback(
    (): Record<string, string> =>
      token ? { Authorization: `Bearer ${token}` } : {},
    [token]
  );

  const loadStatus = useCallback(async () => {
    setMode('loading');
    setAuthError('');
    try {
      const res = await fetch('/api/admin/status', { headers: authHeaders() });
      const data = await res.json();
      setMode(data.mode || 'claimed');
      if (!data.authenticated && token) {
        setToken(null);
      }
    } catch {
      setMode('claimed');
      setAuthError('Could not reach server. Please retry.');
    }
  }, [authHeaders, token]);

  const loadInquiries = useCallback(
    async (bearer: string) => {
      setLoadingData(true);
      setErrorMsg('');
      try {
        const res = await fetch('/api/admin/inquiries', {
          headers: { Authorization: `Bearer ${bearer}` },
        });
        if (res.status === 401) {
          setToken(null);
          return;
        }
        const data = await res.json();
        setInquiries(Array.isArray(data.inquiries) ? data.inquiries : []);
      } catch {
        setErrorMsg('Failed to load poster orders.');
      } finally {
        setLoadingData(false);
      }
    },
    []
  );

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    setFeedback('');
    setErrorMsg('');
    void loadStatus();
  }, [isOpen, loadStatus]);

  useEffect(() => {
    if (isOpen && token) {
      void loadInquiries(token);
    }
  }, [isOpen, token, loadInquiries]);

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

  const handleAuthSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setAuthError('');

    if (!password.trim()) {
      setAuthError('Please enter your admin password.');
      return;
    }
    if (mode === 'setup') {
      if (password.trim().length < 6) {
        setAuthError('Use at least 6 characters for your admin password.');
        return;
      }
      if (password !== confirmPassword) {
        setAuthError('Passwords do not match.');
        return;
      }
    }

    setAuthBusy(true);
    try {
      const endpoint = mode === 'setup' ? '/api/admin/setup' : '/api/admin/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          mode === 'setup'
            ? { password }
            : { email: adminEmail.trim(), password }
        ),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Sign-in failed.');
        return;
      }
      setToken(data.token);
      if (mode === 'setup') {
        setMode('claimed');
      }
      setPassword('');
      setConfirmPassword('');
    } catch {
      setAuthError('Network error. Please try again.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogout = async () => {
    if (token) {
      try {
        await fetch('/api/admin/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        });
      } catch {
        // Ignore network errors on logout
      }
    }
    setToken(null);
    setInquiries([]);
    setFeedback('');
  };

  const handleStatusChange = async (reference: string, status: InquiryStatus) => {
    if (!token) {
      return;
    }
    setErrorMsg('');
    try {
      const res = await fetch(`/api/admin/inquiries/${encodeURIComponent(reference)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) {
        setErrorMsg('Could not update order status.');
        return;
      }
      setInquiries((prev) =>
        prev.map((item) => (item.reference === reference ? { ...item, status } : item))
      );
    } catch {
      setErrorMsg('Could not update order status.');
    }
  };

  const handleDeleteInquiry = async (reference: string) => {
    if (!token) {
      return;
    }
    setErrorMsg('');
    try {
      const res = await fetch(`/api/admin/inquiries/${encodeURIComponent(reference)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        setErrorMsg('Could not delete order.');
        return;
      }
      setInquiries((prev) => prev.filter((item) => item.reference !== reference));
      setFeedback(`Removed order ${reference}.`);
    } catch {
      setErrorMsg('Could not delete order.');
    }
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      setNewImageBase64('');
      setNewImageName('');
      return;
    }
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setErrorMsg('Please select a PNG, JPEG, or WebP image.');
      event.target.value = '';
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setErrorMsg('Image file must be under 5 MB.');
      event.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setNewImageBase64(reader.result);
        setNewImageName(file.name);
        setNewImageUrl('');
        setErrorMsg('');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAddPoster = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!token) {
      return;
    }
    setErrorMsg('');
    setFeedback('');

    if (newTitle.trim().length < 2) {
      setErrorMsg('Please enter a poster title.');
      return;
    }
    if (!newImageBase64 && !isSafeImageUrl(newImageUrl)) {
      setErrorMsg('Upload an image file or enter a valid https:// or /assets/ URL.');
      return;
    }

    setAddingPoster(true);
    try {
      const res = await fetch('/api/admin/posters', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: newTitle.trim(),
          category: newCategory,
          year: newYear.trim() || '2026',
          accentColor: newAccent,
          summary: newSummary.trim(),
          imageFit: newFit,
          imageUrl: newImageBase64 ? undefined : newImageUrl.trim(),
          imageBase64: newImageBase64 || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Could not add poster.');
        return;
      }
      setNewTitle('');
      setNewSummary('');
      setNewImageUrl('');
      setNewImageBase64('');
      setNewImageName('');
      setFeedback(`Added "${data.poster.title}" to your collection.`);
      onPostersChanged();
    } catch {
      setErrorMsg('Could not reach server to add poster.');
    } finally {
      setAddingPoster(false);
    }
  };

  const handleDeletePoster = async (poster: Project) => {
    if (!token) {
      return;
    }
    setErrorMsg('');
    setFeedback('');
    try {
      const res = await fetch(`/api/admin/posters/${encodeURIComponent(poster.id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        setErrorMsg('Could not remove poster.');
        return;
      }
      setFeedback(`Removed "${poster.title}" from the gallery.`);
      onPostersChanged();
    } catch {
      setErrorMsg('Could not remove poster.');
    }
  };

  const handleRestoreDefaults = async () => {
    if (!token) {
      return;
    }
    setErrorMsg('');
    try {
      const res = await fetch('/api/admin/posters/restore-defaults', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        setErrorMsg('Could not restore default posters.');
        return;
      }
      setFeedback('Restored all default posters.');
      onPostersChanged();
    } catch {
      setErrorMsg('Could not restore default posters.');
    }
  };

  const handleChangePassword = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!token) {
      return;
    }
    setErrorMsg('');
    setFeedback('');

    if (!currentPassword.trim()) {
      setErrorMsg('Enter your current admin password.');
      return;
    }
    if (nextPassword.trim().length < 6) {
      setErrorMsg('New password must be at least 6 characters.');
      return;
    }
    if (nextPassword !== confirmNextPassword) {
      setErrorMsg('New passwords do not match.');
      return;
    }

    setChangingPass(true);
    try {
      const res = await fetch('/api/admin/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          currentPassword: currentPassword.trim(),
          newPassword: nextPassword.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Could not update password.');
        return;
      }
      setCurrentPassword('');
      setNextPassword('');
      setConfirmNextPassword('');
      setFeedback('Admin password updated successfully.');
    } catch {
      setErrorMsg('Could not reach server to update password.');
    } finally {
      setChangingPass(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 md:p-6 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#232730] bg-[#111317] text-[#F4F5F7] shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-[#232730] px-6 py-4">
          <div className="flex items-center gap-3 min-w-0">
            <DarkProAvatar className="h-9 w-9" />
            <div className="min-w-0">
              <h2
                id="admin-modal-title"
                className="font-display text-lg font-semibold tracking-tight text-[#F4F5F7] flex items-center gap-2"
              >
                <span>Dark Pro Admin</span>
                {token && <ShieldCheck className="h-4 w-4 text-[#4ADE80]" />}
              </h2>
              <p className="text-xs text-[#8B929E] truncate">{STUDIO_EMAIL}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {token && (
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#2C313C] bg-[#16191F] px-3 py-1.5 text-xs font-medium text-[#B4BAC4] hover:text-[#F4F5F7] hover:bg-[#232730] cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Sign out</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close admin panel"
              className="inline-flex h-9 w-9 items-center justify-center rounded-md text-[#B4BAC4] hover:bg-[#16191F] hover:text-[#F4F5F7] cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="overflow-y-auto px-6 py-6">
          {!token ? (
            <div className="mx-auto max-w-sm py-4">
              <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[#2C313C] bg-[#090A0C] text-[#4ADE80]">
                <Lock className="h-5 w-5" />
              </div>

              <h3 className="mt-4 font-display text-xl font-semibold text-[#F4F5F7]">
                {mode === 'setup' ? 'Set Up Admin Password' : 'Admin Sign-In'}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#B4BAC4]">
                {mode === 'setup'
                  ? 'First-time setup: choose your admin password to lock and manage poster orders and uploads. You can also configure ADMIN_PASSWORD in Secrets.'
                  : 'Enter your admin password to view poster requests and manage your collection.'}
              </p>

              {mode === 'loading' ? (
                <p className="mt-6 text-sm text-[#8B929E]">Checking server status…</p>
              ) : (
                <form onSubmit={handleAuthSubmit} className="mt-6 space-y-4">
                  <div>
                    <label
                      htmlFor="admin-email"
                      className="block text-xs font-medium text-[#B4BAC4]"
                    >
                      Admin email
                    </label>
                    <input
                      id="admin-email"
                      type="email"
                      value={adminEmail}
                      onChange={(e) => setAdminEmail(e.target.value)}
                      autoComplete="email"
                      placeholder={STUDIO_EMAIL}
                      className="mt-1.5 w-full rounded-md border border-[#2C313C] bg-[#090A0C] px-3.5 py-2.5 text-sm text-[#F4F5F7] placeholder:text-[#6B7280] focus:border-[#4ADE80] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="admin-password"
                      className="block text-xs font-medium text-[#B4BAC4]"
                    >
                      {mode === 'setup' ? 'Choose admin password' : 'Admin password'}
                    </label>
                    <input
                      id="admin-password"
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      autoComplete={mode === 'setup' ? 'new-password' : 'current-password'}
                      placeholder="Enter password"
                      className="mt-1.5 w-full rounded-md border border-[#2C313C] bg-[#090A0C] px-3.5 py-2.5 text-sm text-[#F4F5F7] placeholder:text-[#6B7280] focus:border-[#4ADE80] focus:outline-none"
                    />
                  </div>

                  {mode === 'setup' && (
                    <div>
                      <label
                        htmlFor="admin-password-confirm"
                        className="block text-xs font-medium text-[#B4BAC4]"
                      >
                        Confirm password
                      </label>
                      <input
                        id="admin-password-confirm"
                        type="password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        autoComplete="new-password"
                        placeholder="Re-enter password"
                        className="mt-1.5 w-full rounded-md border border-[#2C313C] bg-[#090A0C] px-3.5 py-2.5 text-sm text-[#F4F5F7] placeholder:text-[#6B7280] focus:border-[#4ADE80] focus:outline-none"
                      />
                    </div>
                  )}

                  {authError && (
                    <p className="text-xs text-[#F87171]" role="alert">
                      {authError}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={authBusy}
                    className="w-full rounded-md bg-[#F4F5F7] px-4 py-2.5 text-sm font-medium text-[#090A0C] hover:bg-white disabled:opacity-60 cursor-pointer"
                  >
                    {authBusy
                      ? 'Please wait…'
                      : mode === 'setup'
                      ? 'Claim Admin Access'
                      : 'Sign In'}
                  </button>
                </form>
              )}
            </div>
          ) : (
            <div className="space-y-6">
              {/* Tabs */}
              <div className="flex flex-wrap items-center gap-1 rounded-lg border border-[#232730] bg-[#090A0C] p-1">
                <button
                  type="button"
                  onClick={() => setActiveTab('orders')}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                    activeTab === 'orders'
                      ? 'bg-[#1F242E] text-[#4ADE80]'
                      : 'text-[#8B929E] hover:text-[#F4F5F7]'
                  }`}
                >
                  Poster Orders ({inquiries.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('posters')}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                    activeTab === 'posters'
                      ? 'bg-[#1F242E] text-[#4ADE80]'
                      : 'text-[#8B929E] hover:text-[#F4F5F7]'
                  }`}
                >
                  Collection ({posters.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('contact')}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                    activeTab === 'contact'
                      ? 'bg-[#1F242E] text-[#4ADE80]'
                      : 'text-[#8B929E] hover:text-[#F4F5F7]'
                  }`}
                >
                  Profile &amp; Contact
                </button>
              </div>

              {feedback && (
                <div className="flex items-center gap-2 rounded-lg border border-[#4ADE80]/40 bg-[#14231A] px-3.5 py-2 text-xs text-[#4ADE80]">
                  <Check className="h-3.5 w-3.5 shrink-0" />
                  <span>{feedback}</span>
                </div>
              )}
              {errorMsg && (
                <p className="text-xs text-[#F87171]" role="alert">
                  {errorMsg}
                </p>
              )}

              {/* Tab 1: Orders */}
              {activeTab === 'orders' && (
                <div className="space-y-4">
                  {loadingData ? (
                    <p className="text-sm text-[#8B929E]">Loading poster orders…</p>
                  ) : inquiries.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-[#2C313C] bg-[#090A0C] p-8 text-center">
                      <p className="text-sm font-medium text-[#F4F5F7]">
                        No poster orders yet
                      </p>
                      <p className="mt-1 text-xs text-[#8B929E]">
                        Requests submitted through “Order a Poster” will show up here.
                      </p>
                    </div>
                  ) : (
                    inquiries.map((order) => (
                      <div
                        key={order.reference}
                        className="rounded-xl border border-[#232730] bg-[#090A0C] p-4 space-y-3"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <p className="font-mono text-xs text-[#4ADE80]">
                              {order.reference} · {order.submittedAt}
                            </p>
                            <h4 className="mt-1 text-sm font-semibold text-[#F4F5F7]">
                              {order.name}{' '}
                              {order.company && (
                                <span className="font-normal text-[#8B929E]">
                                  · {order.company}
                                </span>
                              )}
                            </h4>
                            <p className="text-xs text-[#B4BAC4]">
                              {order.email} · {order.service} · {order.budget}
                            </p>
                          </div>

                          <div className="flex items-center gap-2">
                            <select
                              aria-label={`Order status for ${order.reference}`}
                              value={order.status}
                              onChange={(e) =>
                                handleStatusChange(
                                  order.reference,
                                  e.target.value as InquiryStatus
                                )
                              }
                              className="rounded-md border border-[#2C313C] bg-[#16191F] px-2.5 py-1.5 text-xs text-[#F4F5F7] focus:border-[#4ADE80] focus:outline-none"
                            >
                              {(['new', 'in-progress', 'done'] as InquiryStatus[]).map(
                                (statusKey) => (
                                  <option key={statusKey} value={statusKey}>
                                    {STATUS_LABELS[statusKey]}
                                  </option>
                                )
                              )}
                            </select>
                            <button
                              type="button"
                              onClick={() => handleDeleteInquiry(order.reference)}
                              aria-label={`Delete order ${order.reference}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#2C313C] text-[#8B929E] hover:border-[#F87171]/60 hover:text-[#F87171] cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>

                        <p className="text-xs leading-relaxed text-[#B4BAC4] border-t border-[#1D2129] pt-2.5">
                          {order.brief}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* Tab 2: Posters */}
              {activeTab === 'posters' && (
                <div className="space-y-6">
                  <form
                    onSubmit={handleAddPoster}
                    className="rounded-xl border border-[#232730] bg-[#090A0C] p-4 space-y-4"
                  >
                    <div className="flex items-center gap-2">
                      <ImagePlus className="h-4 w-4 text-[#4ADE80]" />
                      <h4 className="text-sm font-semibold text-[#F4F5F7]">
                        Add New Poster
                      </h4>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <input
                        type="text"
                        value={newTitle}
                        onChange={(e) => setNewTitle(e.target.value)}
                        placeholder="Poster title"
                        className="rounded-md border border-[#2C313C] bg-[#111317] px-3 py-2 text-xs text-[#F4F5F7] placeholder:text-[#6B7280] focus:border-[#4ADE80] focus:outline-none"
                      />
                      <select
                        value={newCategory}
                        onChange={(e) =>
                          setNewCategory(e.target.value as ProjectCategory)
                        }
                        className="rounded-md border border-[#2C313C] bg-[#111317] px-3 py-2 text-xs text-[#F4F5F7] focus:border-[#4ADE80] focus:outline-none"
                      >
                        {CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        value={newYear}
                        onChange={(e) => setNewYear(e.target.value)}
                        placeholder="Year (e.g. 2026)"
                        className="rounded-md border border-[#2C313C] bg-[#111317] px-3 py-2 text-xs text-[#F4F5F7] placeholder:text-[#6B7280] focus:border-[#4ADE80] focus:outline-none"
                      />
                      <div className="flex items-center gap-2">
                        <label className="text-xs text-[#8B929E] shrink-0">Glow</label>
                        <input
                          type="color"
                          value={newAccent}
                          onChange={(e) => setNewAccent(e.target.value)}
                          className="h-8 w-10 cursor-pointer rounded border border-[#2C313C] bg-[#111317]"
                        />
                        <select
                          value={newFit}
                          onChange={(e) =>
                            setNewFit(e.target.value as 'cover' | 'contain')
                          }
                          className="flex-1 rounded-md border border-[#2C313C] bg-[#111317] px-2.5 py-2 text-xs text-[#F4F5F7] focus:border-[#4ADE80] focus:outline-none"
                        >
                          <option value="cover">Portrait (fill)</option>
                          <option value="contain">Landscape / Square (fit)</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <label className="flex items-center justify-center rounded-md border border-dashed border-[#303642] bg-[#111317] px-3 py-2 text-xs text-[#B4BAC4] hover:border-[#4ADE80] cursor-pointer truncate">
                        <span>
                          {newImageName ? `Uploaded: ${newImageName}` : 'Upload PNG / JPG / WebP'}
                        </span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          onChange={handleFileChange}
                          className="sr-only"
                        />
                      </label>
                      <input
                        type="url"
                        value={newImageUrl}
                        onChange={(e) => {
                          setNewImageUrl(e.target.value);
                          if (e.target.value) {
                            setNewImageBase64('');
                            setNewImageName('');
                          }
                        }}
                        placeholder="Or paste https:// image URL"
                        className="rounded-md border border-[#2C313C] bg-[#111317] px-3 py-2 text-xs text-[#F4F5F7] placeholder:text-[#6B7280] focus:border-[#4ADE80] focus:outline-none"
                      />
                    </div>

                    <textarea
                      rows={2}
                      value={newSummary}
                      onChange={(e) => setNewSummary(e.target.value)}
                      placeholder="Short caption or description (optional)"
                      className="w-full resize-none rounded-md border border-[#2C313C] bg-[#111317] px-3 py-2 text-xs text-[#F4F5F7] placeholder:text-[#6B7280] focus:border-[#4ADE80] focus:outline-none"
                    />

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      {hiddenCount > 0 ? (
                        <button
                          type="button"
                          onClick={handleRestoreDefaults}
                          className="inline-flex items-center gap-1.5 text-xs text-[#B4BAC4] hover:text-[#F4F5F7] cursor-pointer"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          <span>Restore {hiddenCount} hidden poster(s)</span>
                        </button>
                      ) : (
                        <span />
                      )}
                      <button
                        type="submit"
                        disabled={addingPoster}
                        className="rounded-md bg-[#F4F5F7] px-4 py-2 text-xs font-medium text-[#090A0C] hover:bg-white disabled:opacity-60 cursor-pointer"
                      >
                        {addingPoster ? 'Adding…' : 'Add to Collection'}
                      </button>
                    </div>
                  </form>

                  <div className="divide-y divide-[#232730] rounded-xl border border-[#232730] bg-[#090A0C]">
                    {posters.map((poster) => (
                      <div
                        key={poster.id}
                        className="flex items-center gap-3 px-3.5 py-2.5"
                      >
                        <img
                          src={poster.image}
                          alt={poster.title}
                          className="h-12 w-9 shrink-0 rounded object-cover object-top border border-[#232730]"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-medium text-[#F4F5F7] truncate">
                            {poster.title}
                          </p>
                          <p className="text-[11px] text-[#8B929E]">
                            {poster.category} · {poster.year}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeletePoster(poster)}
                          aria-label={`Remove ${poster.title}`}
                          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-[#8B929E] hover:bg-[#16191F] hover:text-[#F87171] cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Tab 3: Profile & Contact */}
              {activeTab === 'contact' && (
                <div className="space-y-4">
                  <div className="rounded-xl border border-[#232730] bg-[#090A0C] p-6 space-y-5">
                    <div className="flex items-center gap-4">
                      <DarkProAvatar className="h-20 w-20" />
                      <div>
                        <h4 className="font-display text-lg font-semibold text-[#F4F5F7]">
                          Dark Pro
                        </h4>
                        <p className="text-xs text-[#8B929E]">
                          Make Creative · {STUDIO_PRONOUNS} · Graphic Designer &amp; Poster Artist
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 border-t border-[#232730] pt-4">
                      <a
                        href={`mailto:${STUDIO_EMAIL}`}
                        className="flex items-center gap-2.5 rounded-lg border border-[#232730] bg-[#111317] p-3 text-xs text-[#F4F5F7] hover:border-[#4ADE80]"
                      >
                        <Mail className="h-4 w-4 text-[#4ADE80] shrink-0" />
                        <span className="truncate">{STUDIO_EMAIL}</span>
                      </a>
                      <a
                        href={STUDIO_PHONE_HREF}
                        className="flex items-center gap-2.5 rounded-lg border border-[#232730] bg-[#111317] p-3 text-xs text-[#F4F5F7] hover:border-[#EF4444]"
                      >
                        <Phone className="h-4 w-4 text-[#F87171] shrink-0" />
                        <span className="tabular-nums">{STUDIO_PHONE}</span>
                      </a>
                      <a
                        href={STUDIO_INSTAGRAM_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2.5 rounded-lg border border-[#232730] bg-[#111317] p-3 text-xs text-[#F4F5F7] hover:border-[#EF4444]"
                      >
                        <Instagram className="h-4 w-4 text-[#F87171] shrink-0" />
                        <span className="truncate">{STUDIO_INSTAGRAM}</span>
                      </a>
                      <a
                        href={STUDIO_PINTEREST_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2.5 rounded-lg border border-[#232730] bg-[#111317] p-3 text-xs text-[#F4F5F7] hover:border-[#EF4444]"
                      >
                        <ExternalLink className="h-4 w-4 text-[#4ADE80] shrink-0" />
                        <span className="truncate">{STUDIO_PINTEREST_NAME} ({STUDIO_PINTEREST_ID})</span>
                      </a>
                    </div>
                  </div>

                  <div className="rounded-xl border border-[#232730] bg-[#090A0C] p-6">
                    <h4 className="text-sm font-semibold text-[#F4F5F7]">
                      Admin Password
                    </h4>
                    {mode === 'env' ? (
                      <p className="mt-2 text-xs leading-relaxed text-[#B4BAC4]">
                        Your admin password is managed by the{' '}
                        <span className="font-mono text-[#F4F5F7]">ADMIN_PASSWORD</span>{' '}
                        setting in Secrets. Update it there anytime to rotate access.
                      </p>
                    ) : (
                      <form onSubmit={handleChangePassword} className="mt-4 space-y-3">
                        <input
                          type="password"
                          value={currentPassword}
                          onChange={(e) => setCurrentPassword(e.target.value)}
                          autoComplete="current-password"
                          placeholder="Current password"
                          className="w-full rounded-md border border-[#2C313C] bg-[#111317] px-3 py-2 text-xs text-[#F4F5F7] placeholder:text-[#6B7280] focus:border-[#4ADE80] focus:outline-none"
                        />
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <input
                            type="password"
                            value={nextPassword}
                            onChange={(e) => setNextPassword(e.target.value)}
                            autoComplete="new-password"
                            placeholder="New password (min 6 chars)"
                            className="w-full rounded-md border border-[#2C313C] bg-[#111317] px-3 py-2 text-xs text-[#F4F5F7] placeholder:text-[#6B7280] focus:border-[#4ADE80] focus:outline-none"
                          />
                          <input
                            type="password"
                            value={confirmNextPassword}
                            onChange={(e) => setConfirmNextPassword(e.target.value)}
                            autoComplete="new-password"
                            placeholder="Confirm new password"
                            className="w-full rounded-md border border-[#2C313C] bg-[#111317] px-3 py-2 text-xs text-[#F4F5F7] placeholder:text-[#6B7280] focus:border-[#4ADE80] focus:outline-none"
                          />
                        </div>
                        <div className="flex justify-end">
                          <button
                            type="submit"
                            disabled={changingPass}
                            className="rounded-md bg-[#F4F5F7] px-4 py-2 text-xs font-medium text-[#090A0C] hover:bg-white disabled:opacity-60 cursor-pointer"
                          >
                            {changingPass ? 'Updating…' : 'Update Password'}
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
