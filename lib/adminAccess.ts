// Who may open what in the admin panel. Plain data and functions only, so the
// proxy, the API routes and the browser all share one set of rules.

export const ADMIN_SECTIONS = [
  { key: "dashboard", label: "Dashboard", bn: "ড্যাশবোর্ড", note: "Sales totals and latest orders", path: "/management", canManage: false },
  { key: "analytics", label: "Analytics", bn: "অ্যানালিটিক্স", note: "Sales, customer and product reports", path: "/management/analytics", canManage: false },
  { key: "orders", label: "Orders", bn: "অর্ডার", note: "Customer names, phones and addresses", path: "/management/orders", canManage: true },
  { key: "courier", label: "Courier", bn: "কুরিয়ার", note: "Send parcels to the courier", path: "/management/courier", canManage: true },
  { key: "failed-orders", label: "Failed Order Tracking", bn: "অসম্পূর্ণ অর্ডার", note: "Unfinished checkouts to call back", path: "/management/failed-orders", canManage: true },
  { key: "customers", label: "Customers", bn: "কাস্টমার", note: "Customer list and spending", path: "/management/customers", canManage: false },
  { key: "products", label: "Products", bn: "প্রোডাক্ট", note: "Prices, photos, sizes and stock", path: "/management/products", canManage: true },
  { key: "categories", label: "Categories", bn: "ক্যাটাগরি", note: "Category names and photos", path: "/management/categories", canManage: true },
  { key: "groups", label: "Groups", bn: "গ্রুপ", note: "Best Seller, Combo Offers and so on", path: "/management/groups", canManage: true },
  { key: "frontend", label: "Frontend", bn: "ওয়েবসাইট সেটিং", note: "Home banners and store settings", path: "/management/frontend", canManage: true },
] as const;

export type SectionKey = (typeof ADMIN_SECTIONS)[number]["key"];
export type AccessLevel = "view" | "manage";
export type Access = Partial<Record<SectionKey, AccessLevel>>;
export type Viewer = { role: "owner" } | { role: "manager"; id: string; name: string; access: Access };

/** "owner": main admin only. "any": everyone signed in. Otherwise one of these sections at this level. */
export type Requirement = "owner" | "any" | { anyOf: SectionKey[]; level: AccessLevel };

/** Keep only known sections and levels, so a bad value can never grant access. */
export function parseAccess(value: unknown): Access {
  const access: Access = {};
  if (!value || typeof value !== "object") return access;
  const input = value as Record<string, unknown>;
  for (const s of ADMIN_SECTIONS) {
    const level = Object.hasOwn(input, s.key) ? input[s.key] : undefined;
    if (level === "view" || level === "manage") access[s.key] = s.canManage ? level : "view";
  }
  return access;
}

export function allowed(viewer: { role: "owner" } | { role: "manager"; access: Access }, need: Requirement): boolean {
  if (viewer.role === "owner" || need === "any") return true;
  if (need === "owner") return false;
  return need.anyOf.some((key) => viewer.access[key] === "manage" || (need.level === "view" && viewer.access[key] === "view"));
}

/** Anything not listed here is for the main admin only, including routes added later. */
export function requirementFor(pathname: string, method = "GET"): Requirement {
  const parts = pathname.split("/").filter(Boolean);
  const isRead = method === "GET" || method === "HEAD" || method === "OPTIONS";
  const own = (key: string | undefined, level: AccessLevel): Requirement => {
    const section = ADMIN_SECTIONS.find((s) => s.key === key);
    return section ? { anyOf: [section.key], level } : "owner";
  };

  if (parts[0] === "management") {
    if (parts.length === 1) return own("dashboard", "view");
    // The product editor is only useful to someone who can save it.
    return own(parts[1], parts[1] === "products" && parts.length > 2 ? "manage" : "view");
  }

  if (parts[0] !== "api" || parts[1] !== "admin") return "owner";
  const level: AccessLevel = isRead ? "view" : "manage";
  switch (parts[2]) {
    case "notifications":
      return "any"; // The route itself only returns counts the viewer may see.
    case "upload":
      return { anyOf: ["products", "categories", "frontend"], level: "manage" };
    case "hero":
    case "settings":
      return own("frontend", level);
    // These pages read each other's lists (dropdowns, product counts).
    case "products":
      return isRead ? { anyOf: ["products", "categories", "groups"], level } : own("products", level);
    case "categories":
      return isRead ? { anyOf: ["categories", "products"], level } : own("categories", level);
    case "groups":
      return isRead ? { anyOf: ["groups", "products"], level } : own("groups", level);
    default:
      return own(parts[2], level);
  }
}

/** The first page this viewer may open, or null when they have no access at all. */
export function firstPage(viewer: { role: "owner" } | { role: "manager"; access: Access }): string | null {
  return ADMIN_SECTIONS.find((s) => allowed(viewer, requirementFor(s.path)))?.path ?? null;
}
