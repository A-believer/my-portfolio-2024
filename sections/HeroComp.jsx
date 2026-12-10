"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import gsap from "gsap";
import SocialIcons from "../components/SocialIcons";
import { PROFILE } from "../data/portfolio";

export default function HeroComp() {
  const rootRef = useRef(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo(
        "[data-hero-stagger]",
        { opacity: 0, y: 12 },
        {
          opacity: 1,
          y: 0,
          duration: 0.45,
          stagger: 0.08,
          ease: "power2.out",
        }
      );
    }, rootRef);

    return () => ctx.revert();
  }, []);

  return (
    <section ref={rootRef} className="space-y-6">
      <div className="space-y-3">
        <h1
          data-hero-stagger
          className="tecno-heading font-display text-lg sm:text-xl font-semibold tracking-tight text-textI"
        >
          {PROFILE.name}
        </h1>

        <p data-hero-stagger className="text-textII leading-relaxed">
          Full-stack software developer in {PROFILE.location}. I build SaaS
          platforms, healthcare software, commerce backends, and web
          applications from 0 to 1.
        </p>

        <p data-hero-stagger className="text-textII leading-relaxed">
          I&apos;m open to work and collaborate on projects built with the
          languages in my{" "}
          <a
            href={PROFILE.githubUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="editorial-link"
          >
            GitHub profile
          </a>
          . View my{" "}
          <Link href="/work" className="editorial-link">
            selected work
          </Link>
          ,{" "}
          <Link href="/ideas" className="editorial-link">
            share an idea
          </Link>
          , or{" "}
          <a
            href={PROFILE.resumePath}
            download="David_Abolade_Resume.pdf"
            className="editorial-link"
          >
            download my résumé
          </a>
          .
        </p>
      </div>

      <div data-hero-stagger className="pt-2">
        <SocialIcons iconOnly />
      </div>
    </section>
  );
}
