"use client";

import { useEffect, useRef } from "react";
import { motion } from "framer-motion";
import gsap from "gsap";
import { ArrowUpRightIcon } from "@heroicons/react/24/outline";
import { PROJECTS } from "../data/portfolio";

export default function ProjectComp() {
  const listRef = useRef(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo(
        "[data-project-item]",
        { opacity: 0, y: 14 },
        {
          opacity: 1,
          y: 0,
          duration: 0.42,
          stagger: 0.07,
          ease: "power2.out",
        }
      );
    }, listRef);

    return () => ctx.revert();
  }, []);

  return (
    <section ref={listRef} className="space-y-6">
      <div className="space-y-1">
        <h1 className="tecno-heading font-display text-lg sm:text-xl font-semibold tracking-tight text-textI">
          Work
        </h1>
        <p className="text-textII">
          Selected products and systems built for clients and teams.
        </p>
      </div>

      <div className="divide-y divide-hairline">
        {PROJECTS.map((project) => (
          <motion.article
            key={project.id}
            data-project-item
            whileHover={{ x: 3 }}
            transition={{ type: "spring", stiffness: 420, damping: 30 }}
            className="py-5 first:pt-2 last:pb-0 space-y-1.5"
          >
            <div className="flex items-baseline justify-between gap-4">
              <h2 className="text-sm sm:text-[15px] font-medium text-textI">
                {project.name}
              </h2>

              {project.liveUrl && (
                <a
                  href={project.liveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-mono editorial-link shrink-0"
                >
                  <span>View live</span>
                  <ArrowUpRightIcon className="w-3 h-3" />
                </a>
              )}
            </div>

            <p className="text-textII leading-relaxed">{project.summary}</p>
          </motion.article>
        ))}
      </div>
    </section>
  );
}
