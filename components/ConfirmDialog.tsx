'use client';

import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, X } from 'lucide-react';
import { playSound } from '@/lib/sound-manager';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Go Back',
  destructive = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCancel();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onCancel]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-dialog-title"
          onClick={onCancel}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 6 }}
            transition={{ duration: 0.18 }}
            onClick={(e) => e.stopPropagation()}
            className="royal-glass w-full max-w-sm rounded-2xl p-6 text-left"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${
                    destructive
                      ? 'border-red-500/45 bg-red-500/15 text-red-300'
                      : 'border-[#3B82F6]/45 bg-[#3B82F6]/15 text-[#93C5FD]'
                  }`}
                >
                  <AlertTriangle size={20} />
                </div>
                <h2
                  id="confirm-dialog-title"
                  className="font-royal text-lg font-semibold text-[#F8FAFC]"
                >
                  {title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  playSound('click');
                  onCancel();
                }}
                className="rounded-lg p-1.5 text-[#94A3B8] transition hover:bg-white/5 hover:text-white"
                aria-label="Close dialog"
              >
                <X size={18} />
              </button>
            </div>

            <p className="mt-3 text-sm leading-relaxed text-[#CBD5E1]">
              {description}
            </p>

            <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => {
                  playSound('click');
                  onCancel();
                }}
                className="btn-royal-outline w-full rounded-xl px-4 py-3 text-sm font-semibold transition sm:w-auto"
              >
                {cancelLabel}
              </button>
              <button
                type="button"
                onClick={() => {
                  playSound('click');
                  onConfirm();
                }}
                className={`w-full rounded-xl px-4 py-3 text-sm font-bold transition sm:w-auto ${
                  destructive
                    ? 'bg-gradient-to-b from-red-500 to-red-700 text-white shadow-[0_8px_20px_rgba(220,38,38,0.32)] hover:brightness-110'
                    : 'btn-royal-gold'
                }`}
              >
                {confirmLabel}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
