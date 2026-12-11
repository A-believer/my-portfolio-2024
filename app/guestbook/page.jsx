import GuestbookSection from "../../sections/GuestbookSection";
import { buildPageMetadata } from "../../lib/site";

export const metadata = buildPageMetadata({
  title: "Guestbook",
  description:
    "Sign David Abolade's guestbook to mark your visit and read notes from other visitors.",
  path: "/guestbook",
});

export default function GuestbookPage() {
  return <GuestbookSection />;
}
