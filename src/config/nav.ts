import { TrendingUp, Wand2, LayoutGrid, Users, Compass, Play, Info, BarChart3, Swords, type LucideIcon } from "lucide-react";

export type NavGroup = "create" | "explore";

export interface NavItem {
  title: string;
  url: string;
  icon: LucideIcon;
  group: NavGroup;
  description: string;
}

export const NAV_ITEMS: NavItem[] = [
  // Create — make ads
  { title: "Trends", url: "/trends", icon: TrendingUp, group: "create", description: "Spot what's working in your industry" },
  { title: "Generate Ad", url: "/ads", icon: Wand2, group: "create", description: "Brief the AI and ship a campaign" },
  { title: "My Ads", url: "/my-ads", icon: LayoutGrid, group: "create", description: "Your saved ad library" },
  { title: "Analytics", url: "/analytics", icon: BarChart3, group: "create", description: "Performance of your campaigns" },
  { title: "Competitors", url: "/competitors", icon: Swords, group: "create", description: "See how Fortune 500 rivals advertise" },
  // Explore — discover & share
  { title: "Community", url: "/community", icon: Users, group: "explore", description: "See what others are remixing" },
  { title: "Discover", url: "/discover", icon: Compass, group: "explore", description: "Twitter-style feed of every scraped trend" },
  { title: "Public Feed", url: "/feed", icon: Play, group: "explore", description: "Full-screen reels of trends and ads" },
  { title: "About", url: "/about", icon: Info, group: "explore", description: "How AdFlow works, end to end" },
];

export const NAV_GROUPS: { id: NavGroup; label: string }[] = [
  { id: "create", label: "Create" },
  { id: "explore", label: "Explore" },
];

export const findNavItem = (pathname: string): NavItem | undefined =>
  NAV_ITEMS.find((item) => pathname.startsWith(item.url));
