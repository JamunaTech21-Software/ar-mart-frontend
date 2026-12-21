import type { ComponentType, SVGProps } from "react";
import { Droplet, Flame, Gift, Leaf, ShieldCheck, Soup, Tag, type LucideProps } from "lucide-react";

/**
 * Category icons used when a category has no image (AM-24 icon names), drawn as in
 * PDF 01 / 28: a 26px outline icon on a tinted disc. Two tints:
 *   green  — green-50 disc, primary icon (wheat, date, seed, tea, organic)
 *   peach  — peach-50 disc, rust icon (oil, honey, pickle, combo, offer, pepper)
 * The upright wheat sprig, honey jar, date and seed have no close Lucide icon, so they are drawn here in the
 * same 24px / round-stroke style.
 */
export type CategoryTint = "green" | "peach";

type IconComponent = ComponentType<LucideProps> | ComponentType<SVGProps<SVGSVGElement> & { size?: number; strokeWidth?: number }>;

function Outline({ size = 24, strokeWidth = 2, children, ...rest }: SVGProps<SVGSVGElement> & { size?: number; strokeWidth?: number }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...rest}
    >
      {children}
    </svg>
  );
}

/** Upright wheat sprig (PDF 01 "Rice & lentils"). */
function WheatSprig(props: SVGProps<SVGSVGElement> & { size?: number; strokeWidth?: number }) {
  return (
    <Outline {...props}>
      <path d="M12 21V7" />
      <path d="M12 3c1.2 1 1.2 3 0 4-1.2-1-1.2-3 0-4z" />
      <path d="M12 11c0-2 1.5-3.5 3.5-3.5 0 2-1.5 3.5-3.5 3.5z" />
      <path d="M12 11c0-2-1.5-3.5-3.5-3.5 0 2 1.5 3.5 3.5 3.5z" />
      <path d="M12 15.5c0-2 1.5-3.5 3.5-3.5 0 2-1.5 3.5-3.5 3.5z" />
      <path d="M12 15.5c0-2-1.5-3.5-3.5-3.5 0 2 1.5 3.5 3.5 3.5z" />
    </Outline>
  );
}

/** Jar with a lid band (PDF 01 "Honey"). */
function HoneyJar(props: SVGProps<SVGSVGElement> & { size?: number; strokeWidth?: number }) {
  return (
    <Outline {...props}>
      <rect x="6.5" y="3" width="11" height="18" rx="2.5" />
      <path d="M6.5 7.5h11" />
    </Outline>
  );
}

/** Tilted oval (PDF 01 "Dates"). */
function DateFruit(props: SVGProps<SVGSVGElement> & { size?: number; strokeWidth?: number }) {
  return (
    <Outline {...props}>
      <ellipse cx="12" cy="12" rx="4.5" ry="8.5" transform="rotate(25 12 12)" />
    </Outline>
  );
}

/** Oval with a centre line (PDF 01 "Nuts & seeds"). */
function Seed(props: SVGProps<SVGSVGElement> & { size?: number; strokeWidth?: number }) {
  return (
    <Outline {...props}>
      <ellipse cx="12" cy="12" rx="5" ry="8.5" />
      <path d="M12 5.5v13" />
    </Outline>
  );
}

const ICONS = {
  wheat: { Icon: WheatSprig, tint: "green" },
  droplet: { Icon: Droplet, tint: "peach" },
  "honey-jar": { Icon: HoneyJar, tint: "peach" },
  date: { Icon: DateFruit, tint: "green" },
  seed: { Icon: Seed, tint: "green" },
  "pickle-jar": { Icon: Soup, tint: "peach" },
  "tea-cup": { Icon: Leaf, tint: "green" },
  gift: { Icon: Gift, tint: "peach" },
  "badge-check": { Icon: ShieldCheck, tint: "green" },
  tag: { Icon: Tag, tint: "peach" },
  // Not drawn in the PDF (whole / mixed spices): nearest Lucide icon.
  pepper: { Icon: Flame, tint: "peach" },
} satisfies Record<string, { Icon: IconComponent; tint: CategoryTint }>;

export type CategoryIconName = keyof typeof ICONS;
/** Every icon the API knows, for the icon list in the admin panel. */
export const categoryIconNames = Object.keys(ICONS) as CategoryIconName[];

const FALLBACK = { Icon: Leaf as IconComponent, tint: "green" as CategoryTint };

export function categoryIcon(name: string | null | undefined): { Icon: IconComponent; tint: CategoryTint } {
  return name && Object.hasOwn(ICONS, name) ? ICONS[name as CategoryIconName] : FALLBACK;
}
