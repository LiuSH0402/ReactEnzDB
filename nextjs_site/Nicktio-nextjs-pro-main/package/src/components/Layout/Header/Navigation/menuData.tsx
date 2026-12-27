import type { HeaderItem } from "../../../../types/menu";
import { primaryNavigation } from "@/lib/siteNavigation";

export const headerData: HeaderItem[] = primaryNavigation.map((item) => ({
  label: item.label,
  href: item.href,
  ...(item.children ? {
    submenu: item.children.map(({ label, href }) => ({ label, href })),
  } : {}),
}));
