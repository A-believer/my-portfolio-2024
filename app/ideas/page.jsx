import IdeaBoxSection from "../../sections/IdeaBoxSection";
import { buildPageMetadata } from "../../lib/site";

export const metadata = buildPageMetadata({
  title: "Pitch an Idea",
  description:
    "Have an app, tool, software, or game idea you haven't had time to build? Submit it here—selected ideas get built by David Abolade.",
  path: "/ideas",
  keywords: ["Pitch an idea", "Build my app idea", "Product builder"],
});

export default function IdeasPage() {
  return <IdeaBoxSection />;
}
