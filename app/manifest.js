export default function manifest() {
  return {
    id: "david-abolade-2026",
    name: "David Abolade — Full-Stack Software Developer",
    short_name: "David Abolade",
    description:
      "Personal portfolio of David Abolade. Full-stack software developer building SaaS, healthcare software, and web applications.",
    start_url: "/",
    display: "standalone",
    background_color: "#111111",
    theme_color: "#111111",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
      {
        src: "/apple-icon",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  };
}
