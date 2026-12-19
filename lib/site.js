export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://davedev.vercel.app"
).replace(/\/+$/, "");

export const APP_NAME = "david-abolade-2026";
export const SITE_NAME = "David Abolade";
export const TWITTER_HANDLE = "@theDavid_AO";

export function buildPageMetadata({
  title,
  absoluteTitle,
  description,
  path = "/",
  keywords = [],
}) {
  const fullTitle = absoluteTitle || `${title} — ${SITE_NAME}`;

  return {
    title: absoluteTitle ? { absolute: absoluteTitle } : title,
    description,
    ...(keywords.length > 0 ? { keywords } : {}),
    alternates: {
      canonical: path,
    },
    openGraph: {
      title: fullTitle,
      description,
      url: path,
      siteName: SITE_NAME,
      type: "website",
      locale: "en_US",
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
      creator: TWITTER_HANDLE,
    },
  };
}
