export const PROFILE = {
  name: "David Abolade",
  handle: "A-believer",
  location: "Lagos, Nigeria",
  email: "a.believer001@gmail.com",
  notificationEmail: "a.believer001@gmail.com",
  githubUrl: "https://github.com/A-believer",
  buyMeAMaltUrl: "https://buymeamalt.com/@davidabolade",
  resumePath: "/David_Abolade_Resume.pdf",
};

export const SOCIAL_LINKS = [
  {
    id: "email",
    label: "Email",
    value: "a.believer001@gmail.com",
    href: "mailto:a.believer001@gmail.com",
    external: false,
  },
  {
    id: "github",
    label: "GitHub",
    value: "github.com/A-believer",
    href: "https://github.com/A-believer",
    external: true,
  },
  {
    id: "linkedin",
    label: "LinkedIn",
    value: "linkedin.com/in/thedavid-ao",
    href: "https://www.linkedin.com/in/thedavid-ao",
    external: true,
  },
  {
    id: "twitter",
    label: "X (Twitter)",
    value: "x.com/theDavid_AO",
    href: "https://x.com/theDavid_AO",
    external: true,
  },
  {
    id: "whatsapp",
    label: "WhatsApp",
    value: "+234 813 814 6850",
    href: "https://wa.me/2348138146850",
    external: true,
  },
  {
    id: "buymeamalt",
    label: "Buy Me a Malt",
    value: "buymeamalt.com/@davidabolade",
    href: "https://buymeamalt.com/@davidabolade",
    external: true,
  },
];

// `invertOnDark`: logo is dark-on-transparent, so it is inverted on dark/tecno tiles.
export const PROJECTS = [
  {
    id: "cerium6",
    name: "Cerium6",
    logo: "/logos/cerium6.png",
    invertOnDark: false,
    liveUrl: "https://cerium6.com",
    summary:
      "Multi-tenant lab management and reporting SaaS for diagnostic centers—automating lab certificates, verification, and workspace admin.",
    tech: ["Next.js", "React", "TypeScript", "Vite", "Firebase", "Redux Toolkit", "TanStack Query", "Radix UI", "React-PDF", "Tailwind CSS"],
  },
  {
    id: "premium-expert-services",
    name: "Premium Expert Services (Expets)",
    logo: "/logos/expets.png",
    invertOnDark: false,
    liveUrl: "https://www.expets.co.uk",
    summary:
      "UK-wide commercial and CQC-compliant healthcare cleaning platform with quotes, automated documents, and operations management.",
    tech: ["Next.js", "React", "TypeScript", "Tailwind CSS", "shadcn/ui", "Framer Motion", "Laravel", "PHP", "DomPDF", "Vite"],
  },
  {
    id: "curalevia-health",
    name: "Curalevia Health",
    logo: "/logos/curalevia.png",
    invertOnDark: false,
    liveUrl: "https://curaleviahealth.com",
    summary:
      "Healthcare platform connecting patients, clinical teams, and vendors for appointments, wellness assessments, and care commerce.",
    tech: ["Next.js", "React", "TypeScript", "Redux Toolkit", "Tailwind CSS", "Framer Motion", "NestJS", "Prisma", "PostgreSQL (Neon)", "Swagger"],
  },
  {
    id: "dudurewa",
    name: "Dudurewa's Kitchen",
    logo: "/logos/dudurewa.png",
    invertOnDark: true,
    liveUrl: "https://dudurewas-kitchen-frontend.vercel.app",
    summary:
      "Food ordering system with an online storefront, order and inventory backend, and automated WhatsApp ordering.",
    tech: ["Next.js", "TypeScript", "Tailwind CSS", "Laravel", "PHP", "Sanctum", "Node.js", "Express", "PostgreSQL", "Redis"],
  },
  {
    id: "hernexcube",
    name: "Hernex Cube",
    logo: "/logos/hernexcube.png",
    invertOnDark: false,
    liveUrl: "https://hernexcube.com",
    summary:
      "Performance marketing agency site built for paid ads, SEO, growth audits, and client onboarding.",
    tech: ["Next.js", "React", "TypeScript", "Tailwind CSS", "Radix UI", "Framer Motion", "React Hook Form", "Zod"],
  },
];
