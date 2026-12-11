import { SITE_URL } from "../lib/site";

export default function sitemap() {
  const now = new Date();
  const routes = [
    { path: "/", changeFrequency: "monthly", priority: 1.0 },
    { path: "/work", changeFrequency: "monthly", priority: 0.9 },
    { path: "/ideas", changeFrequency: "monthly", priority: 0.8 },
    { path: "/guestbook", changeFrequency: "weekly", priority: 0.7 },
    { path: "/contact", changeFrequency: "yearly", priority: 0.8 },
  ];

  return routes.map((route) => ({
    url: `${SITE_URL}${route.path}`,
    lastModified: now,
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }));
}
