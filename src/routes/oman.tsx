import { createFileRoute } from "@tanstack/react-router";
import { HazardWorkspace } from "@/components/hazards/HazardWorkspace";
export const Route = createFileRoute("/oman")({
  head: () => ({
    meta: [
      { title: "Oman Disaster Intelligence — NATURAVISION" },
      {
        name: "description",
        content:
          "Explore available disaster reports in Oman, governorate camera navigation and verified emergency information.",
      },
      { property: "og:title", content: "Oman Disaster Intelligence — NATURAVISION" },
      {
        property: "og:description",
        content:
          "Source-attributed disaster monitoring for Oman with transparent reporting limitations.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => <HazardWorkspace oman />,
});
