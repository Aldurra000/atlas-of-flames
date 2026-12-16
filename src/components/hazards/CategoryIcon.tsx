import { Flame, Waves, Wind, Activity, Mountain, Sun, type LucideProps } from "lucide-react";
import type { Category } from "@/lib/hazards/types";
const icons = {
  wildfires: Flame,
  floods: Waves,
  storms: Wind,
  earthquakes: Activity,
  landslides: Mountain,
  drought: Sun,
};
export function CategoryIcon({ category, ...props }: LucideProps & { category: Category }) {
  const Icon = icons[category];
  return <Icon {...props} />;
}
