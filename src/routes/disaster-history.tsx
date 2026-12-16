import { createFileRoute, Link } from "@tanstack/react-router";
import { HazardWorkspace } from "@/components/hazards/HazardWorkspace";
export const Route = createFileRoute("/disaster-history")({
  head: () => ({
    meta: [
      { title: "Disaster History Explorer — NATURAVISION" },
      {
        name: "description",
        content:
          "Compare reported natural disaster activity over historical date ranges while preserving the multi-year MODIS and VIIRS fire archive.",
      },
      { property: "og:title", content: "Disaster History Explorer — NATURAVISION" },
      {
        property: "og:description",
        content:
          "Date-based disaster reports, period comparisons and preserved NASA fire archives.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => (
    <>
      <div className="mb-3 flex flex-wrap gap-3 text-xs">
        <Link to="/history" className="text-primary">
          Multi-year MODIS / VIIRS fire archive →
        </Link>
        <Link
          to="/disasters/$category"
          params={{ category: "earthquakes" }}
          className="text-primary"
        >
          Earthquake history →
        </Link>
      </div>
      <HazardWorkspace history />
    </>
  ),
});
