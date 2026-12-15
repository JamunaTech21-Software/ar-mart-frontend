import {
  FlaskConicalOff,
  Leaf,
  Lock,
  MapPin,
  ShieldCheck,
  Truck,
  Undo2,
  Zap,
  type LucideIcon,
  type LucideProps,
} from "lucide-react";

/** Icon names the API uses for the trust strip and the delivery box (PDF 01, 03). */
const ICONS: Record<string, LucideIcon> = {
  truck: Truck,
  "map-pin": MapPin,
  return: Undo2,
  shield: ShieldCheck,
  leaf: Leaf,
  "flask-off": FlaskConicalOff,
  lock: Lock,
  bolt: Zap,
};

export function InfoIcon({ name, ...props }: Omit<LucideProps, "name"> & { name: string }) {
  const Icon = ICONS[name] ?? Leaf;
  return <Icon aria-hidden="true" {...props} />;
}
