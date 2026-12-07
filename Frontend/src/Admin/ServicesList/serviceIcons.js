import {
  BadgeCheck,
  Cog,
  Drill,
  Hammer,
  Home,
  PanelsTopLeft,
  PackageCheck,
  ShieldCheck,
  Sparkles,
  Wrench,
} from "lucide-react";

export const serviceIconOptions = [
  { value: "Wrench", label: "Wrench", Icon: Wrench },
  { value: "ShieldCheck", label: "Shield", Icon: ShieldCheck },
  { value: "Cog", label: "Settings", Icon: Cog },
  { value: "Hammer", label: "Hammer", Icon: Hammer },
  { value: "PackageCheck", label: "Package", Icon: PackageCheck },
  { value: "Drill", label: "Drill", Icon: Drill },
  { value: "Home", label: "Home", Icon: Home },
  { value: "Sparkles", label: "Premium", Icon: Sparkles },
  { value: "PanelsTopLeft", label: "Panels", Icon: PanelsTopLeft },
  { value: "BadgeCheck", label: "Verified", Icon: BadgeCheck },
];

export const serviceIconByName = Object.fromEntries(
  serviceIconOptions.map((option) => [option.value, option]),
);
