import HeroComp from "../sections/HeroComp";
import { buildPageMetadata } from "../lib/site";

export const metadata = buildPageMetadata({
  absoluteTitle: "David Abolade — Full-Stack Software Developer",
  description:
    "Full-stack software developer based in Lagos, Nigeria building SaaS platforms, healthcare software, commerce backends, and web applications. Open to work and collaboration.",
  path: "/",
  keywords: [
    "David Abolade",
    "Software Developer",
    "Full-Stack Engineer",
    "Lagos",
    "SaaS",
  ],
});

export default function AboutPage() {
  return <HeroComp />;
}
