"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import gsap from "gsap";
import CountryCodeSelect from "../components/CountryCodeSelect";
import { useToast } from "../context/ToastContext";

const CATEGORIES = [
  { id: "app", label: "App" },
  { id: "software", label: "Software" },
  { id: "tool", label: "Tool" },
  { id: "game", label: "Game" },
  { id: "other", label: "Other" },
];

export default function IdeaBoxSection() {
  const rootRef = useRef(null);
  const { toast } = useToast();
  const [countryKey, setCountryKey] = useState("NG:+234");
  const [dialCode, setDialCode] = useState("+234");
  const [form, setForm] = useState({
    category: "app",
    customCategory: "",
    title: "",
    idea: "",
    name: "",
    email: "",
    phoneNumber: "",
    allowContact: true,
    website: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo(
        "[data-idea-animate]",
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    setSuccess("");

    const trimmedPhone = form.phoneNumber.trim();
    const combinedPhone = trimmedPhone ? `${dialCode} ${trimmedPhone}` : "";

    try {
      const res = await fetch("/api/ideas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category: form.category,
          customCategory:
            form.category === "other" ? form.customCategory.trim() : "",
          title: form.title,
          idea: form.idea,
          name: form.name,
          email: form.email,
          phone: combinedPhone,
          allowContact: form.allowContact,
          website: form.website,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg = data.error || "Could not submit your idea.";
        setError(msg);
        toast.error(msg);
        return;
      }

      setForm({
        category: "app",
        customCategory: "",
        title: "",
        idea: "",
        name: "",
        email: "",
        phoneNumber: "",
        allowContact: true,
        website: "",
      });
      const msg = "Idea received. Thank you for sharing it!";
      setSuccess(msg);
      toast.success(msg, "Idea Submitted");
    } catch {
      const msg = "Network error while submitting. Please try again.";
      setError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section ref={rootRef} className="space-y-5">
      <div data-idea-animate className="space-y-1.5">
        <h1 className="tecno-heading font-display text-lg sm:text-xl font-semibold tracking-tight text-textI">
          Got an Idea?
        </h1>
        <p className="text-textII leading-relaxed">
          Have an app, tool, software, or game idea you haven&apos;t had time
          to build? Drop it here—I&apos;ll review submissions and select the ones
          I&apos;ll build.
        </p>
      </div>

      <form
        data-idea-animate
        onSubmit={handleSubmit}
        className="tecno-surface space-y-4 p-4 sm:p-5 rounded-lg border border-border bg-bg-secondary/40"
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

        <div className="space-y-2">
          <span className="font-mono text-xs text-textII block">
            What kind of idea is it?
          </span>
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((cat) => {
              const active = form.category === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setForm({ ...form, category: cat.id })}
                  className={`px-3 py-1.5 rounded-md text-xs font-mono transition-all cursor-pointer ${
                    active ? "pill-active" : "pill-inactive"
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          <AnimatePresence>
            {form.category === "other" && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.2 }}
                className="overflow-hidden pt-1.5"
              >
                <label
                  htmlFor="idea-custom-category"
                  className="font-mono text-[11px] text-textIII block mb-1"
                >
                  Specify what kind
                </label>
                <input
                  id="idea-custom-category"
                  type="text"
                  required
                  minLength={2}
                  maxLength={60}
                  value={form.customCategory}
                  onChange={(e) =>
                    setForm({ ...form, customCategory: e.target.value })
                  }
                  placeholder="e.g. Chrome extension, CLI, automation..."
                  className="w-full px-3 py-2 rounded-md bg-bgColor border border-border text-xs text-textI placeholder:text-textIII focus:border-border-strong focus:outline-none"
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="space-y-1">
          <label
            htmlFor="idea-title"
            className="font-mono text-xs text-textII block"
          >
            Title
          </label>
          <input
            id="idea-title"
            type="text"
            required
            maxLength={120}
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="Short name for your idea"
            className="w-full px-3 py-2 rounded-md bg-bgColor border border-border text-xs text-textI placeholder:text-textIII focus:border-border-strong focus:outline-none"
          />
        </div>

        <div className="space-y-1">
          <label
            htmlFor="idea-details"
            className="font-mono text-xs text-textII block"
          >
            Your Idea
          </label>
          <textarea
            id="idea-details"
            rows={4}
            required
            minLength={10}
            maxLength={3000}
            value={form.idea}
            onChange={(e) => setForm({ ...form, idea: e.target.value })}
            placeholder="What does it do and who is it for?"
            className="w-full px-3 py-2 rounded-md bg-bgColor border border-border text-xs text-textI placeholder:text-textIII focus:border-border-strong focus:outline-none resize-y"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1">
            <label
              htmlFor="idea-name"
              className="font-mono text-xs text-textII block"
            >
              Name
            </label>
            <input
              id="idea-name"
              type="text"
              required
              maxLength={100}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Your name"
              className="w-full px-3 py-2 rounded-md bg-bgColor border border-border text-xs text-textI placeholder:text-textIII focus:border-border-strong focus:outline-none"
            />
          </div>

          <div className="space-y-1">
            <label
              htmlFor="idea-email"
              className="font-mono text-xs text-textII block"
            >
              Email
            </label>
            <input
              id="idea-email"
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
          <label
            htmlFor="idea-phone"
            className="font-mono text-xs text-textII block"
          >
            Phone <span className="text-textIII">(optional)</span>
          </label>
          <div className="flex items-stretch gap-2">
            <CountryCodeSelect
              value={countryKey}
              onChange={(key, country) => {
                setCountryKey(key);
                setDialCode(country.dial);
              }}
            />
            <input
              id="idea-phone"
              type="tel"
              maxLength={25}
              value={form.phoneNumber}
              onChange={(e) =>
                setForm({ ...form, phoneNumber: e.target.value })
              }
              placeholder="801 234 5678"
              className="w-full px-3 py-2 rounded-md bg-bgColor border border-border text-xs text-textI placeholder:text-textIII focus:border-border-strong focus:outline-none"
            />
          </div>
        </div>

        <label className="flex items-start gap-2 text-xs text-textII cursor-pointer select-none">
          <input
            type="checkbox"
            checked={form.allowContact}
            onChange={(e) =>
              setForm({ ...form, allowContact: e.target.checked })
            }
            className="mt-0.5 rounded border-border accent-current cursor-pointer"
          />
          <span>Contact me for further details about my idea.</span>
        </label>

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
          {submitting ? "Submitting..." : "Submit Idea"}
        </button>
      </form>
    </section>
  );
}
