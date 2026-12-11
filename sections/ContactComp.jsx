"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import {
  ClipboardDocumentIcon,
  ClipboardDocumentCheckIcon,
} from "@heroicons/react/24/outline";
import { PROFILE } from "../data/portfolio";
import { useToast } from "../context/ToastContext";

export default function ContactComp() {
  const rootRef = useRef(null);
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);
  const [form, setForm] = useState({
    name: "",
    email: "",
    subject: "",
    message: "",
    website: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo(
        "[data-contact-animate]",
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

  const handleCopyEmail = () => {
    if (!navigator?.clipboard) return;
    navigator.clipboard.writeText(PROFILE.email);
    setCopied(true);
    toast.success("Email copied to clipboard.");
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    setSuccess("");

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg = data.error || "Could not send your message.";
        setError(msg);
        toast.error(msg);
        return;
      }

      setForm({ name: "", email: "", subject: "", message: "", website: "" });
      const msg = "Message sent! I'll get back to you soon.";
      setSuccess(msg);
      toast.success(msg, "Message Sent");
    } catch {
      const msg = "Network error while sending. Please try again.";
      setError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section ref={rootRef} className="space-y-5">
      <div data-contact-animate className="space-y-2">
        <h1 className="tecno-heading font-display text-lg sm:text-xl font-semibold tracking-tight text-textI">
          Contact
        </h1>
        <p className="text-textII leading-relaxed">
          Open to work and collaborate. Send a note below or email me directly.
        </p>
        <div className="inline-flex items-center gap-2 text-xs font-mono">
          <a href={`mailto:${PROFILE.email}`} className="editorial-link">
            {PROFILE.email}
          </a>
          <button
            type="button"
            onClick={handleCopyEmail}
            aria-label={copied ? "Email copied" : "Copy email address"}
            title={copied ? "Copied" : "Copy email address"}
            className="p-1.5 rounded-md border border-border bg-bg-secondary/70 hover:border-border-strong text-textII hover:text-textI transition-colors cursor-pointer"
          >
            {copied ? (
              <ClipboardDocumentCheckIcon className="w-3.5 h-3.5 text-status" />
            ) : (
              <ClipboardDocumentIcon className="w-3.5 h-3.5" />
            )}
          </button>
        </div>
      </div>

      <form
        data-contact-animate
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
              htmlFor="contact-name"
              className="font-mono text-xs text-textII block"
            >
              Name
            </label>
            <input
              id="contact-name"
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
              htmlFor="contact-email"
              className="font-mono text-xs text-textII block"
            >
              Email
            </label>
            <input
              id="contact-email"
              type="email"
              required
              maxLength={160}
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="you@company.com"
              className="w-full px-3 py-2 rounded-md bg-bgColor border border-border text-xs text-textI placeholder:text-textIII focus:border-border-strong focus:outline-none"
            />
          </div>
        </div>

        <div className="space-y-1">
          <label
            htmlFor="contact-subject"
            className="font-mono text-xs text-textII block"
          >
            Subject <span className="text-textIII">(optional)</span>
          </label>
          <input
            id="contact-subject"
            type="text"
            maxLength={150}
            value={form.subject}
            onChange={(e) => setForm({ ...form, subject: e.target.value })}
            placeholder="Role, collaboration, or inquiry"
            className="w-full px-3 py-2 rounded-md bg-bgColor border border-border text-xs text-textI placeholder:text-textIII focus:border-border-strong focus:outline-none"
          />
        </div>

        <div className="space-y-1">
          <label
            htmlFor="contact-message"
            className="font-mono text-xs text-textII block"
          >
            Message
          </label>
          <textarea
            id="contact-message"
            rows={4}
            required
            minLength={5}
            maxLength={3000}
            value={form.message}
            onChange={(e) => setForm({ ...form, message: e.target.value })}
            placeholder="How can we work together?"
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
          {submitting ? "Sending..." : "Send Message"}
        </button>
      </form>
    </section>
  );
}
