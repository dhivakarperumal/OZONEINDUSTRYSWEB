import { createElement } from "react";
import { Package } from "lucide-react";
import { categoryIconOptions } from "./categoryIconOptions";

const iconByName = new Map(
  categoryIconOptions.map(({ name, component }) => [name, component]),
);

export function CategoryIcon({ name = "Package", className = "h-5 w-5" }) {
  return createElement(iconByName.get(name) || Package, {
    className,
    "aria-hidden": true,
  });
}
