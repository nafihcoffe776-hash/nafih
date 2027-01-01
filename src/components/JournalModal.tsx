import { useEffect } from 'react';
import { X } from 'lucide-react';
import type { JournalEntry } from '../data/studioData';

interface JournalModalProps {
  entry: JournalEntry | null;
  onClose: () => void;
}

export function JournalModal({ entry, onClose }: JournalModalProps) {
  useEffect(() => {
    if (!entry) {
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
  }, [entry, onClose]);

  if (!entry) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="journal-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 md:p-6 backdrop-blur-md"
      onClick={onClose}
    >
      <article
        className="relative flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#232730] bg-[#111317] text-[#F4F5F7] shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#232730] px-6 py-5 md:px-10">
          <div>
            <p className="text-xs text-[#8B929E]">
              {entry.topic} · {entry.date} · {entry.readTime}
            </p>
            <h2
              id="journal-modal-title"
              className="mt-2 font-display text-2xl font-semibold tracking-tight text-[#F4F5F7] text-balance"
            >
              {entry.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close note"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md text-[#B4BAC4] transition-colors duration-150 hover:bg-[#16191F] hover:text-[#F4F5F7] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="overflow-y-auto px-6 py-8 md:px-10">
          <div className="max-w-[65ch] space-y-5 text-base leading-[1.7] text-[#D0D5DD]">
            {entry.body.map((paragraph, index) => (
              <p key={index}>{paragraph}</p>
            ))}
          </div>

          <div className="mt-10 border-t border-[#232730] pt-6 flex items-center justify-between text-sm text-[#8B929E]">
            <span>Notes by Dark Pro</span>
            <button
              type="button"
              onClick={onClose}
              className="font-medium text-[#F4F5F7] hover:text-[#4ADE80] transition-colors duration-150 cursor-pointer"
            >
              Close note
            </button>
          </div>
        </div>
      </article>
    </div>
  );
}
