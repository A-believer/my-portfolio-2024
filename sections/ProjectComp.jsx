"use client";

import { useEffect, useRef } from "react";
import { motion } from "framer-motion";
import gsap from "gsap";
import { ArrowUpRightIcon } from "@heroicons/react/24/outline";
import { PROJECTS } from "../data/portfolio";

function displayHost(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

export default function ProjectComp() {
  const listRef = useRef(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo(
        "[data-project-item]",
        { opacity: 0, y: 14 },
        { opacity: 1, y: 0, duration: 0.42, stagger: 0.07, ease: "power2.out" }
      );
    }, listRef);
    return () => ctx.revert();
  }, []);

  return (
    <section ref={listRef} className="space-y-6">
      <div className="space-y-1">
        <h1 className="tecno-heading font-display text-xl sm:text-2xl font-bold tracking-tight text-textI">
          Work
        </h1>
        <p className="text-textII">Products I&apos;ve designed and built.</p>
      </div>

      <div className="divide-y divide-hairline">
        {PROJECTS.map((project) => (
          <motion.article
            key={project.id}
            data-project-item
            whileHover={{ x: 3 }}
            transition={{ type: "spring", stiffness: 420, damping: 30 }}
            className="py-5 first:pt-2 last:pb-0 flex gap-4"
          >
            <div className="logo-tile shrink-0 w-11 h-11 sm:w-12 sm:h-12 rounded-xl border border-border flex items-center justify-center p-1.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={project.logo}
                alt={`${project.name} logo`}
                width={48}
                height={48}
                loading="lazy"
                className={`w-full h-full object-contain ${project.invertOnDark ? "logo-invert-dark" : ""}`}
              />
            </div>

            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <h2 className="font-display text-[15px] font-semibold text-textI">
                  {project.name}
                </h2>
                {project.liveUrl && (
                  <a
                    href={project.liveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs editorial-link shrink-0"
                  >
                    <span>{displayHost(project.liveUrl)}</span>
                    <ArrowUpRightIcon className="w-3 h-3" />
                  </a>
                )}
              </div>

              <p className="text-textII leading-relaxed">{project.summary}</p>

              <ul className="flex flex-wrap gap-1.5 pt-0.5" aria-label={`${project.name} technologies`}>
                {project.tech.map((t) => (
                  <li
                    key={t}
                    className="tech-chip text-[11px] px-2 py-0.5 rounded-full border"
                  >
                    {t}
                  </li>
                ))}
              </ul>
            </div>
          </motion.article>
        ))}
      </div>
    </section>
  );
}
