import {
  LayoutDashboard, FilePlus, FileText, Users, Package, ShieldCheck, FileMinus2, Wallet,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  short?: string;
  icon: LucideIcon;
  adminOnly?: boolean;
}

export const NAV_ITEMS: NavItem[] = [
  { href: "/dashboard",    label: "Dashboard",    short: "Home",     icon: LayoutDashboard },
  { href: "/requests/new", label: "New Request",  short: "New",      icon: FilePlus },
  { href: "/requests",     label: "All Requests", short: "Requests", icon: FileText },
  { href: "/payments",     label: "Payments",     short: "Payments", icon: Wallet },
  { href: "/credit-notes", label: "Credit Notes", icon: FileMinus2 },
  { href: "/customers",    label: "Customers",    icon: Users },
  { href: "/products",     label: "Products",     icon: Package },
];

export const ADMIN_ITEM: NavItem = { href: "/admin", label: "Admin Panel", icon: ShieldCheck, adminOnly: true };

/** Items shown as bottom tabs on phones; the rest live under "More". */
export const TAB_HREFS = ["/dashboard", "/requests/new", "/requests", "/payments"];

export function isActivePath(pathname: string, href: string): boolean {
  if (href === "/dashboard") return pathname === "/dashboard";
  // "/requests" must not light up while on "/requests/new"
  if (href === "/requests") return pathname.startsWith("/requests") && !pathname.startsWith("/requests/new");
  return pathname === href || pathname.startsWith(href + "/");
}

export const ROLE_LABELS: Record<string, string> = {
  admin: "Administrator",
  accountant: "Accountant",
  sales_officer: "Sales Officer",
};
