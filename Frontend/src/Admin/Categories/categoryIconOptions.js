import {
  Boxes,
  DoorOpen,
  Grid2X2,
  Home,
  Layers,
  Package,
  PanelsTopLeft,
  ShieldCheck,
  Sparkles,
  Wrench,
} from "lucide-react";

export const categoryIconOptions = [
  { name: "Package", label: "Package", component: Package },
  { name: "Boxes", label: "Boxes", component: Boxes },
  { name: "Grid2X2", label: "Grid", component: Grid2X2 },
  { name: "Layers", label: "Layers", component: Layers },
  { name: "ShieldCheck", label: "Shield", component: ShieldCheck },
  { name: "DoorOpen", label: "Door", component: DoorOpen },
  { name: "Home", label: "Home", component: Home },
  { name: "Sparkles", label: "Sparkles", component: Sparkles },
  { name: "PanelsTopLeft", label: "Panels", component: PanelsTopLeft },
  { name: "Wrench", label: "Tools", component: Wrench },
];
