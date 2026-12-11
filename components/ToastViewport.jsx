"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  CheckCircleIcon,
  ExclamationCircleIcon,
  InformationCircleIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";
import { useToast } from "../context/ToastContext";

export default function ToastViewport() {
  const { toasts, dismissToast } = useToast();

  return (
    <div
      className="fixed top-16 right-4 z-[60] flex flex-col gap-2 w-[calc(100vw-2rem)] max-w-xs pointer-events-none"
      aria-live="polite"
      aria-atomic="true"
    >
      <AnimatePresence mode="popLayout" initial={false}>
        {toasts.map((item) => {
          const Icon =
            item.type === "success"
              ? CheckCircleIcon
              : item.type === "error"
              ? ExclamationCircleIcon
              : InformationCircleIcon;

          const iconColor =
            item.type === "success"
              ? "text-status"
              : item.type === "error"
              ? "text-red-400"
              : "text-accent";

          return (
            <motion.div
              key={item.id}
              layout
              initial={{ opacity: 0, x: 24, scale: 0.96 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 24, scale: 0.96 }}
              transition={{ type: "spring", stiffness: 420, damping: 30 }}
              role="status"
              className="pointer-events-auto tecno-surface rounded-xl border border-border-strong bg-bg-secondary/95 backdrop-blur-md px-3.5 py-2.5 shadow-xl flex items-start gap-2.5 text-xs"
            >
              <Icon className={`w-4 h-4 shrink-0 mt-0.5 ${iconColor}`} />
              <div className="min-w-0 flex-1 space-y-0.5">
                {item.title && (
                  <p className="font-display font-semibold text-textI">
                    {item.title}
                  </p>
                )}
                <p className="text-textII leading-snug break-words">
                  {item.message}
                </p>
              </div>
              <button
                type="button"
                onClick={() => dismissToast(item.id)}
                aria-label="Dismiss notification"
                className="p-0.5 rounded text-textIII hover:text-textI transition-colors cursor-pointer shrink-0"
              >
                <XMarkIcon className="w-3.5 h-3.5" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
