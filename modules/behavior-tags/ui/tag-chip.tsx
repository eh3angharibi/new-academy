import { cn } from "@/lib/utils";
import { DEFAULT_TAG_COLOR, TAG_COLOR_PATTERN } from "../schema";

function chipTextColor(color: string) {
  const rgb = [1, 3, 5].map((start) => Number.parseInt(color.slice(start, start + 2), 16) / 255);
  const [red, green, blue] = rgb.map((channel) =>
    channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4,
  );
  const luminance = red * 0.2126 + green * 0.7152 + blue * 0.0722;
  return luminance > 0.179 ? "#000000" : "#ffffff";
}

export function TagChip({
  name,
  color,
  inactive = false,
}: {
  name: string;
  color: string;
  inactive?: boolean;
}) {
  const backgroundColor = TAG_COLOR_PATTERN.test(color) ? color : DEFAULT_TAG_COLOR;
  return (
    <span
      className={cn(
        "inline-block max-w-full rounded-full px-2.5 py-0.5 text-xs font-semibold [overflow-wrap:anywhere]",
        inactive && "line-through",
      )}
      style={{ backgroundColor, color: chipTextColor(backgroundColor), printColorAdjust: "exact" }}
      title={inactive ? "برچسب غیرفعال" : undefined}
    >
      {name}
      {inactive && <span className="sr-only"> (غیرفعال)</span>}
    </span>
  );
}
