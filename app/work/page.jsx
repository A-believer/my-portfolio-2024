import ProjectComp from "../../sections/ProjectComp";
import { buildPageMetadata } from "../../lib/site";

export const metadata = buildPageMetadata({
  title: "Work",
  description:
    "Selected production projects built by David Abolade: Cerium6, Premium Expert Services (Expets), Curalevia Health, Dudurewa's Kitchen, and Hernex Cube.",
  path: "/work",
  keywords: [
    "Cerium6",
    "Expets",
    "Curalevia Health",
    "Dudurewa's Kitchen",
    "Hernex Cube",
  ],
});

export default function WorkPage() {
  return <ProjectComp />;
}
