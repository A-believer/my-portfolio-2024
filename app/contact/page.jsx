import ContactComp from "../../sections/ContactComp";
import { buildPageMetadata } from "../../lib/site";

export const metadata = buildPageMetadata({
  title: "Contact",
  description:
    "Contact David Abolade for full-time software engineering roles, freelance product builds, and technical collaborations.",
  path: "/contact",
});

export default function ContactPage() {
  return <ContactComp />;
}
