"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { SidebarItem } from "./dashboard-shell";

function Links({ items }: { items: SidebarItem[] }) {
  const pathname = usePathname();
  return <nav aria-label="Workspace navigation" className="dashboard-links">{items.map(item => {
    const current = pathname ? !item.href.includes("#") && (item.match ? item.match.some(path => pathname === path || pathname.startsWith(path + "/")) : item.href.split("?")[0] === pathname) : item.current;
    const Destination = item.documentNavigation ? "a" : Link;
    return <Destination key={item.href} href={item.href} aria-current={current ? "page" : undefined}><span aria-hidden="true" className="dashboard-nav-mark" />{item.label}</Destination>;
  })}</nav>;
}
export default function DashboardNavigation({ items, mobile = false }: { items: SidebarItem[]; mobile?: boolean }) {
  if (!mobile) return <Links items={items} />;
  return <details onClick={event => {
    if ((event.target as HTMLElement).closest("a")) event.currentTarget.open = false;
  }} onKeyDown={event => {
    if (event.key === "Escape" && event.currentTarget.open) {
      event.preventDefault(); event.currentTarget.open = false;
      event.currentTarget.querySelector("summary")?.focus();
    }
  }}><summary>Menu <span aria-hidden="true">☰</span></summary><Links items={items} /></details>;
}
