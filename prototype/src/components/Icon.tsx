import type { LucideIcon } from "lucide-react";

const iconSizes = {
  inline: 16,
  button: 20,
  navigation: 24,
  category: 32,
  featured: 48,
} as const;

export function Icon({
  glyph: Glyph,
  size = "inline",
}: {
  glyph: LucideIcon;
  size?: keyof typeof iconSizes;
}) {
  return <Glyph size={iconSizes[size]} strokeWidth={1.75} absoluteStrokeWidth aria-hidden="true" focusable="false" />;
}
