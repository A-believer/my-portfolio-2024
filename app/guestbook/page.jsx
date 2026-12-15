import GuestbookSection from "../../sections/GuestbookSection";
import { listGuestbookEntries } from "../../lib/db";
import { buildPageMetadata } from "../../lib/site";

export const dynamic = "force-dynamic";

export const metadata = buildPageMetadata({
  title: "Guestbook",
  description:
    "Sign David Abolade's guestbook to mark your visit and read notes from other visitors.",
  path: "/guestbook",
});

export default async function GuestbookPage() {
  let initialEntries = [];
  let initialLoadError = "";

  try {
    const result = await listGuestbookEntries(100);
    initialEntries = Array.isArray(result?.entries) ? result.entries : [];
  } catch (error) {
    initialLoadError =
      error?.message || "Unable to load guestbook entries right now.";
  }

  return (
    <GuestbookSection
      initialEntries={initialEntries}
      initialLoadError={initialLoadError}
    />
  );
}
