"use client";

import { EnvelopeIcon } from "@heroicons/react/24/outline";
import GithubComp from "./icons/GithubComp";
import LinkedInComp from "./icons/LinkedInComp";
import TwitterComp from "./icons/TwitterComp";
import MaltIcon from "./icons/MaltIcon";
import { SOCIAL_LINKS } from "../data/portfolio";

function WhatsAppIcon({ className = "w-4 h-4" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M3 21l1.65-3.8a9 9 0 1 1 3.4 2.9L3 21" />
      <path d="M9 10a.5.5 0 0 0 1 0V9a.5.5 0 0 0-1 0v1a5 5 0 0 0 5 5h1a.5.5 0 0 0 0-1h-1a.5.5 0 0 0 0 1" />
    </svg>
  );
}

const ICONS = {
  email: EnvelopeIcon,
  github: GithubComp,
  linkedin: LinkedInComp,
  twitter: TwitterComp,
  whatsapp: WhatsAppIcon,
  buymeamalt: MaltIcon,
};

export default function SocialIcons({ iconOnly = false }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {SOCIAL_LINKS.map((item) => {
        const Icon = ICONS[item.id] || EnvelopeIcon;
        return (
          <a
            key={item.id}
            href={item.href}
            target={item.external ? "_blank" : undefined}
            rel={item.external ? "noopener noreferrer" : undefined}
            aria-label={`${item.label}: ${item.value}`}
            title={`${item.label} (${item.value})`}
            className={`inline-flex items-center gap-1.5 rounded-md border border-border bg-bg-secondary/70 hover:border-border-strong hover:text-textI text-textII transition-colors ${
              iconOnly ? "p-2" : "px-2.5 py-1.5 text-xs"
            }`}
          >
            <Icon className="w-4 h-4 shrink-0" />
            {!iconOnly && <span>{item.label}</span>}
          </a>
        );
      })}
    </div>
  );
}
