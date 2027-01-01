import { useEffect, useState } from 'react';
import { Check, ExternalLink, Instagram, Mail, Phone, User, X } from 'lucide-react';
import {
  STUDIO_EMAIL,
  STUDIO_INSTAGRAM,
  STUDIO_INSTAGRAM_URL,
  STUDIO_PHONE,
  STUDIO_PHONE_HREF,
  STUDIO_PINTEREST_ID,
  STUDIO_PINTEREST_URL,
} from '../data/studioData';
import type { CustomerUser } from './AuthModal';
import {
  hasValidationErrors,
  validateInquiryForm,
  type InquiryFormData,
  type InquiryFormErrors,
} from '../utils/portfolio';

interface SavedInquiry extends InquiryFormData {
  reference: string;
  submittedAt: string;
  emailNotification?: 'sent' | 'manual' | 'failed';
  notifyEmail?: string;
}

interface InquiryModalProps {
  isOpen: boolean;
  initialService?: string;
  user: CustomerUser | null;
  userToken: string | null;
  onOpenAuth: () => void;
  onClose: () => void;
}

const SERVICE_OPTIONS = [
  'Social & Promo Posters',
  'Character & Pop-Culture Composites',
  'Malayalam & English Typography',
  'Multi-Poster Campaign Packs',
];

const BUDGET_OPTIONS = [
  '₹100 – ₹300',
  '₹300 – ₹750',
  '₹750 – ₹2,000',
  '₹2,000+',
];

function mapDisciplineToService(discipline?: string): string {
  if (!discipline) {
    return '';
  }
  if (discipline === 'Promotional') {
    return 'Social & Promo Posters';
  }
  if (discipline === 'Seasonal' || discipline === 'Character Art') {
    return 'Character & Pop-Culture Composites';
  }
  return SERVICE_OPTIONS.includes(discipline) ? discipline : '';
}

export function InquiryModal({
  isOpen,
  initialService,
  user,
  userToken,
  onOpenAuth,
  onClose,
}: InquiryModalProps) {
  const [formData, setFormData] = useState<InquiryFormData>({
    name: user?.name ?? '',
    email: user?.email ?? '',
    company: '',
    service: mapDisciplineToService(initialService),
    budget: '',
    brief: '',
  });
  const [errors, setErrors] = useState<InquiryFormErrors>({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmation, setConfirmation] = useState<SavedInquiry | null>(null);

  useEffect(() => {
    if (isOpen) {
      setFormData((prev) => ({
        ...prev,
        name: user?.name ?? prev.name,
        email: user?.email ?? prev.email,
        service: mapDisciplineToService(initialService) || prev.service,
      }));
      setErrors({});
      setSubmitError('');
      setConfirmation(null);
    }
  }, [isOpen, initialService, user]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) {
    return null;
  }

  const handleChange = (field: keyof InquiryFormData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (field in errors && errors[field as keyof InquiryFormErrors]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field as keyof InquiryFormErrors];
        return next;
      });
    }
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitError('');
    const validation = validateInquiryForm(formData);

    if (hasValidationErrors(validation)) {
      setErrors(validation);
      return;
    }

    setSubmitting(true);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (userToken) {
        headers.Authorization = `Bearer ${userToken}`;
      }
      const response = await fetch('/api/inquiries', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          name: formData.name.trim(),
          email: formData.email.trim(),
          company: formData.company.trim(),
          service: formData.service,
          budget: formData.budget,
          brief: formData.brief.trim(),
        }),
      });
      const data = await response.json();
      if (!response.ok || !data.inquiry) {
        setSubmitError(data.error || 'Could not submit your request. Please try again.');
        return;
      }

      setConfirmation({
        ...(data.inquiry as SavedInquiry),
        emailNotification: data.emailNotification,
        notifyEmail: data.notifyEmail || STUDIO_EMAIL,
      });
      setFormData({
        name: user?.name ?? '',
        email: user?.email ?? '',
        company: '',
        service: '',
        budget: '',
        brief: '',
      });
    } catch {
      setSubmitError('Could not reach the server. Please email or call directly below.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="inquiry-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 md:p-6 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-[#232730] bg-[#111317] text-[#F4F5F7] shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#232730] px-6 py-5 md:px-8">
          <div>
            <h2
              id="inquiry-title"
              className="font-display text-2xl font-semibold tracking-tight text-[#F4F5F7]"
            >
              Order a Poster
            </h2>
            <p className="mt-1 text-sm text-[#8B929E]">
              Single promo posters starting at ₹100. Typical turnaround 24–48 hours.
            </p>
            <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#B4BAC4]">
              <a
                href={`mailto:${STUDIO_EMAIL}`}
                className="inline-flex items-center gap-1.5 hover:text-[#4ADE80] transition-colors"
              >
                <Mail className="h-3.5 w-3.5 text-[#8B929E]" />
                <span>{STUDIO_EMAIL}</span>
              </a>
              <a
                href={STUDIO_PHONE_HREF}
                className="inline-flex items-center gap-1.5 hover:text-[#4ADE80] transition-colors tabular-nums"
              >
                <Phone className="h-3.5 w-3.5 text-[#8B929E]" />
                <span>{STUDIO_PHONE}</span>
              </a>
              <a
                href={STUDIO_INSTAGRAM_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 hover:text-[#F87171] transition-colors"
              >
                <Instagram className="h-3.5 w-3.5 text-[#F87171]" />
                <span>{STUDIO_INSTAGRAM}</span>
              </a>
              <a
                href={STUDIO_PINTEREST_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 hover:text-[#F87171] transition-colors"
              >
                <ExternalLink className="h-3.5 w-3.5 text-[#F87171]" />
                <span>{STUDIO_PINTEREST_ID}</span>
              </a>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close inquiry dialog"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md text-[#B4BAC4] transition-colors duration-150 hover:bg-[#16191F] hover:text-[#F4F5F7] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="overflow-y-auto px-6 py-6 md:px-8">
          {confirmation ? (
            <div className="py-4">
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#4ADE80] text-[#090A0C]">
                <Check className="h-5 w-5" />
              </div>
              <h3 className="mt-5 font-display text-xl font-semibold text-[#F4F5F7]">
                Brief received, {confirmation.name}
              </h3>
              <p className="mt-2 max-w-[52ch] text-sm leading-relaxed text-[#B4BAC4]">
                Your poster order has been saved under reference{' '}
                <span className="font-mono font-medium text-[#F4F5F7]">
                  {confirmation.reference}
                </span>
                .{' '}
                {confirmation.emailNotification === 'sent' ? (
                  <>
                    A copy has been emailed directly to{' '}
                    <span className="font-medium text-[#4ADE80]">
                      {confirmation.notifyEmail || STUDIO_EMAIL}
                    </span>
                    .
                  </>
                ) : (
                  <>
                    Tap below to send this order straight to{' '}
                    <span className="font-medium text-[#F4F5F7]">
                      {confirmation.notifyEmail || STUDIO_EMAIL}
                    </span>{' '}
                    from your email app.
                  </>
                )}
              </p>

              <dl className="mt-6 space-y-3 border-t border-b border-[#232730] py-5 text-sm">
                <div className="flex items-baseline justify-between gap-4">
                  <dt className="text-[#8B929E]">Poster Type</dt>
                  <dd className="font-medium text-[#F4F5F7] text-right">
                    {confirmation.service}
                  </dd>
                </div>
                <div className="flex items-baseline justify-between gap-4">
                  <dt className="text-[#8B929E]">Estimated Budget</dt>
                  <dd className="font-medium text-[#F4F5F7] tabular-nums">
                    {confirmation.budget}
                  </dd>
                </div>
                <div className="flex items-baseline justify-between gap-4">
                  <dt className="text-[#8B929E]">Date</dt>
                  <dd className="font-medium text-[#F4F5F7] tabular-nums">
                    {confirmation.submittedAt}
                  </dd>
                </div>
              </dl>

              <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
                <a
                  href={`mailto:${confirmation.notifyEmail || STUDIO_EMAIL}?subject=${encodeURIComponent(
                    `Poster Order ${confirmation.reference} — ${confirmation.service}`
                  )}&body=${encodeURIComponent(
                    `Hi Dark Pro,\n\nOrder Ref: ${confirmation.reference}\nName: ${confirmation.name}\nEmail: ${confirmation.email}\nBrand/Handle: ${confirmation.company || '-'}\nService: ${confirmation.service}\nBudget: ${confirmation.budget}\n\nIdea:\n${confirmation.brief}`
                  )}`}
                  className="inline-flex items-center gap-2 rounded-md bg-gradient-to-r from-[#16A34A] to-[#DC2626] px-4 py-2.5 text-sm font-medium text-white hover:brightness-110 cursor-pointer"
                >
                  <Mail className="h-4 w-4" />
                  <span>Send to {STUDIO_EMAIL}</span>
                </a>
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-md border border-[#2C313C] bg-[#16191F] px-5 py-2.5 text-sm font-medium text-[#F4F5F7] transition-colors duration-150 hover:bg-[#232730] cursor-pointer"
                >
                  Back to Posters
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="space-y-5">
              {/* Quiet customer account status banner */}
              <div className="flex items-center justify-between gap-3 rounded-lg border border-[#232730] bg-[#0B0D10] px-3.5 py-2.5 text-xs">
                {user ? (
                  <span className="inline-flex items-center gap-2 text-[#4ADE80]">
                    <User className="h-3.5 w-3.5" />
                    <span>Signed in as <strong className="text-[#F4F5F7]">{user.name}</strong> — saved to your orders</span>
                  </span>
                ) : (
                  <>
                    <span className="text-[#B4BAC4]">Want to track your order status later?</span>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenAuth();
                      }}
                      className="font-medium text-[#4ADE80] hover:text-[#F87171] whitespace-nowrap cursor-pointer"
                    >
                      Sign In / Sign Up
                    </button>
                  </>
                )}
              </div>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="inquiry-name"
                    className="block text-sm font-medium text-[#F4F5F7]"
                  >
                    Your name
                  </label>
                  <input
                    id="inquiry-name"
                    name="name"
                    type="text"
                    value={formData.name}
                    onChange={(event) => handleChange('name', event.target.value)}
                    placeholder="Nafih"
                    aria-invalid={Boolean(errors.name)}
                    className="mt-1.5 w-full rounded-md border border-[#2C313C] bg-[#090A0C] px-3.5 py-2.5 text-sm text-[#F4F5F7] placeholder:text-[#6B7280] focus:border-[#4ADE80] focus:outline-none"
                  />
                  {errors.name && (
                    <p className="mt-1.5 text-xs text-[#F87171]" role="alert">
                      {errors.name}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="inquiry-email"
                    className="block text-sm font-medium text-[#F4F5F7]"
                  >
                    Email address
                  </label>
                  <input
                    id="inquiry-email"
                    name="email"
                    type="email"
                    value={formData.email}
                    onChange={(event) => handleChange('email', event.target.value)}
                    placeholder="you@example.com"
                    aria-invalid={Boolean(errors.email)}
                    className="mt-1.5 w-full rounded-md border border-[#2C313C] bg-[#090A0C] px-3.5 py-2.5 text-sm text-[#F4F5F7] placeholder:text-[#6B7280] focus:border-[#4ADE80] focus:outline-none"
                  />
                  {errors.email && (
                    <p className="mt-1.5 text-xs text-[#F87171]" role="alert">
                      {errors.email}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label
                  htmlFor="inquiry-company"
                  className="block text-sm font-medium text-[#F4F5F7]"
                >
                  Page or brand name{' '}
                  <span className="font-normal text-[#8B929E]">(optional)</span>
                </label>
                <input
                  id="inquiry-company"
                  name="company"
                  type="text"
                  value={formData.company}
                  onChange={(event) => handleChange('company', event.target.value)}
                  placeholder="Instagram handle or brand"
                  className="mt-1.5 w-full rounded-md border border-[#2C313C] bg-[#090A0C] px-3.5 py-2.5 text-sm text-[#F4F5F7] placeholder:text-[#6B7280] focus:border-[#4ADE80] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="inquiry-service"
                    className="block text-sm font-medium text-[#F4F5F7]"
                  >
                    Poster type
                  </label>
                  <select
                    id="inquiry-service"
                    name="service"
                    value={formData.service}
                    onChange={(event) => handleChange('service', event.target.value)}
                    aria-invalid={Boolean(errors.service)}
                    className="mt-1.5 w-full rounded-md border border-[#2C313C] bg-[#090A0C] px-3.5 py-2.5 text-sm text-[#F4F5F7] focus:border-[#4ADE80] focus:outline-none"
                  >
                    <option value="">Select a service</option>
                    {SERVICE_OPTIONS.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                  {errors.service && (
                    <p className="mt-1.5 text-xs text-[#F87171]" role="alert">
                      {errors.service}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="inquiry-budget"
                    className="block text-sm font-medium text-[#F4F5F7]"
                  >
                    Budget range
                  </label>
                  <select
                    id="inquiry-budget"
                    name="budget"
                    value={formData.budget}
                    onChange={(event) => handleChange('budget', event.target.value)}
                    aria-invalid={Boolean(errors.budget)}
                    className="mt-1.5 w-full rounded-md border border-[#2C313C] bg-[#090A0C] px-3.5 py-2.5 text-sm text-[#F4F5F7] focus:border-[#4ADE80] focus:outline-none"
                  >
                    <option value="">Select a range</option>
                    {BUDGET_OPTIONS.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                  {errors.budget && (
                    <p className="mt-1.5 text-xs text-[#F87171]" role="alert">
                      {errors.budget}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label
                  htmlFor="inquiry-brief"
                  className="block text-sm font-medium text-[#F4F5F7]"
                >
                  Poster idea &amp; text
                </label>
                <textarea
                  id="inquiry-brief"
                  name="brief"
                  rows={4}
                  value={formData.brief}
                  onChange={(event) => handleChange('brief', event.target.value)}
                  placeholder="Tell me the character or topic, headline text (Malayalam or English), color mood, and deadline."
                  aria-invalid={Boolean(errors.brief)}
                  className="mt-1.5 w-full resize-none rounded-md border border-[#2C313C] bg-[#090A0C] px-3.5 py-2.5 text-sm text-[#F4F5F7] placeholder:text-[#6B7280] focus:border-[#4ADE80] focus:outline-none"
                />
                {errors.brief && (
                  <p className="mt-1.5 text-xs text-[#F87171]" role="alert">
                    {errors.brief}
                  </p>
                )}
              </div>

              {submitError && (
                <p className="text-xs text-[#F87171]" role="alert">
                  {submitError}
                </p>
              )}

              <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:items-center sm:justify-end">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-md border border-[#2C313C] bg-[#16191F] px-5 py-2.5 text-sm font-medium text-[#B4BAC4] transition-colors duration-150 hover:bg-[#232730] hover:text-[#F4F5F7] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-md bg-gradient-to-r from-[#16A34A] to-[#DC2626] px-5 py-2.5 text-sm font-medium text-white transition-all duration-150 hover:brightness-110 disabled:opacity-60 cursor-pointer"
                >
                  {submitting ? 'Sending…' : 'Place Poster Order'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
