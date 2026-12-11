"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import gsap from "gsap";
import { useToast } from "../context/ToastContext";

function formatEntryDate(value) {
  try {
    return new Intl.DateTimeFormat(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
    }).format(new Date(value));
  } catch {
    return "";
  }
}

export default function GuestbookSection() {
  const rootRef = useRef(null);
  const { toast } = useToast();
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    name: "",
    email: "",
    comment: "",
    website: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo(
        "[data-gb-animate]",
        { opacity: 0, y: 12 },
        {
          opacity: 1,
          y: 0,
          duration: 0.4,
          stagger: 0.08,
          ease: "power2.out",
        }
      );
    }, rootRef);
    return () => ctx.revert();
  }, []);

  useEffect(() => {
    fetch("/api/guestbook")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (Array.isArray(data?.entries)) {
          setEntries(data.entries);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    setSuccess("");

    try {
      const res = await fetch("/api/guestbook", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg = data.error || "Could not sign the guestbook.";
        setError(msg);
        toast.error(msg);
        return;
      }

      if (data.entry) {
        setEntries((prev) => [data.entry, ...prev]);
      }
      setForm({ name: "", email: "", comment: "", website: "" });
      const msg = "Signed! Thanks for visiting.";
      setSuccess(msg);
      toast.success(msg, "Guestbook");
    } catch {
      const msg = "Network error while signing. Please try again.";
      setError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section ref={rootRef} className="space-y-6">
      <div data-gb-animate className="space-y-1">
        <h1 className="tecno-heading font-display text-lg sm:text-xl font-semibold tracking-tight text-textI">
          Guestbook
        </h1>
        <p className="text-textII">Sign below to mark your visit.</p>
      </div>

      <form
        data-gb-animate
        onSubmit={handleSubmit}
        className="tecno-surface space-y-3.5 p-4 sm:p-5 rounded-lg border border-border bg-bg-secondary/40"
      >
        <input
          type="text"
          name="website"
          value={form.website}
          onChange={(e) => setForm({ ...form, website: e.target.value })}
          tabIndex={-1}
          autoComplete="off"
          className="hidden"
          aria-hidden="true"
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1">
            <label
              htmlFor="gb-name"
              className="font-mono text-xs text-textII block"
            >
              Name
            </label>
            <input
              id="gb-name"
              type="text"
              required
              maxLength={80}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Your name"
              className="w-full px-3 py-2 rounded-md bg-bgColor border border-border text-xs text-textI placeholder:text-textIII focus:border-border-strong focus:outline-none"
            />
          </div>

          <div className="space-y-1">
            <label
              htmlFor="gb-email"
              className="font-mono text-xs text-textII block"
            >
              Email <span className="text-textIII">(private)</span>
            </label>
            <input
              id="gb-email"
              type="email"
              required
              maxLength={160}
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="you@example.com"
              className="w-full px-3 py-2 rounded-md bg-bgColor border border-border text-xs text-textI placeholder:text-textIII focus:border-border-strong focus:outline-none"
            />
          </div>
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <label
              htmlFor="gb-comment"
              className="font-mono text-xs text-textII block"
            >
              Comment
            </label>
            <span className="font-mono text-[11px] text-textIII">
              {form.comment.length}/400
            </span>
          </div>
          <textarea
            id="gb-comment"
            rows={2}
            required
            minLength={2}
            maxLength={400}
            value={form.comment}
            onChange={(e) => setForm({ ...form, comment: e.target.value })}
            placeholder="Leave a note..."
            className="w-full px-3 py-2 rounded-md bg-bgColor border border-border text-xs text-textI placeholder:text-textIII focus:border-border-strong focus:outline-none resize-y"
          />
        </div>

        {error && (
          <p className="text-xs text-red-400 font-mono" role="alert">
            {error}
          </p>
        )}
        {success && (
          <p className="text-xs text-status font-mono" role="status">
            {success}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="btn-primary px-4 py-2 rounded-md text-xs font-mono font-medium disabled:opacity-50 cursor-pointer"
        >
          {submitting ? "Signing..." : "Sign Guestbook"}
        </button>
      </form>

      <div data-gb-animate className="space-y-2">
        {loading ? (
          <p className="text-xs font-mono text-textIII">Loading entries...</p>
        ) : entries.length === 0 ? (
          <p className="text-xs text-textIII">No signatures yet.</p>
        ) : (
          <ul className="divide-y divide-hairline">
            {entries.map((entry) => (
              <motion.li
                key={entry.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22 }}
                className="py-3 first:pt-1 space-y-1"
              >
                <p className="text-textI leading-relaxed">{entry.comment}</p>
                <p className="font-mono text-[11px] text-textIII">
                  {entry.name}
                  {entry.created_at ? ` · ${formatEntryDate(entry.created_at)}` : ""}
                </p>
              </motion.li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
