import { createFileRoute, notFound } from "@tanstack/react-router";
import { HazardWorkspace } from "@/components/hazards/HazardWorkspace";
import { CATEGORIES, CATEGORY_META } from "@/lib/hazards/types";

export const Route = createFileRoute("/disasters/$category")({
  loader: ({ params }) => {
    const category = CATEGORIES.find((c) => c === params.category);
    if (!category) throw notFound();
    return { category };
  },
  head: ({ loaderData }) => {
    const label = loaderData ? CATEGORY_META[loaderData.category].label : "Disaster Monitoring";
    const title = `${label} Intelligence — NATURAVISION`;
    const description = `Explore source-attributed ${label.toLowerCase()} reports on a 3D Earth with date, country and event filters.`;
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
    };
  },
  component: DisasterPage,
});
function DisasterPage() {
  const { category } = Route.useLoaderData();
  return <HazardWorkspace key={category} category={category} />;
}
