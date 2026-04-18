import { ReactNode } from "react";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/AppSidebar";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Bell, Search, Sparkles } from "lucide-react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { NAV_GROUPS, NAV_ITEMS, findNavItem } from "@/config/nav";

export const AppLayout = ({ children }: { children: ReactNode }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const current = findNavItem(location.pathname);
  const groupLabel = current ? NAV_GROUPS.find((g) => g.id === current.group)?.label : null;
  const pageTitle = current?.title ?? "Dashboard";

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full bg-background">
        <AppSidebar />
        <div className="flex-1 flex flex-col min-w-0">
          <header className="h-16 border-b border-border bg-card/70 backdrop-blur-xl flex items-center px-4 gap-3 sticky top-0 z-20">
            <SidebarTrigger />
            <Link
              to="/"
              className="hidden md:flex items-center text-sm gap-2 hover:opacity-90 transition-opacity"
            >
              <Sparkles className="w-3.5 h-3.5 text-primary" />
              <span className="text-muted-foreground">AdFlow</span>
              {groupLabel && (
                <>
                  <span className="text-muted-foreground/50">/</span>
                  <span className="text-muted-foreground">{groupLabel}</span>
                </>
              )}
              <span className="text-muted-foreground/50">/</span>
              <span className="font-semibold bg-gradient-primary bg-clip-text text-transparent">
                {pageTitle}
              </span>
            </Link>

            {/* Always-visible top nav, grouped by Create / Explore */}
            <nav className="hidden lg:flex items-center gap-1 ml-4">
              {NAV_GROUPS.map((group, gIdx) => (
                <div key={group.id} className="flex items-center gap-1">
                  {gIdx > 0 && <div className="w-px h-5 bg-border mx-2" aria-hidden />}
                  {NAV_ITEMS.filter((i) => i.group === group.id).map((item) => {
                    const active = location.pathname.startsWith(item.url);
                    return (
                      <NavLink
                        key={item.url}
                        to={item.url}
                        className={`px-3 py-1.5 rounded-full text-xs font-medium flex items-center gap-1.5 transition-all ${
                          active
                            ? "bg-gradient-primary text-primary-foreground shadow-glow"
                            : "text-muted-foreground hover:text-foreground hover:bg-accent"
                        }`}
                      >
                        <item.icon className="w-3.5 h-3.5" />
                        {item.title}
                      </NavLink>
                    );
                  })}
                </div>
              ))}
            </nav>

            <div className="flex-1" />
            <div className="relative hidden xl:block w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input placeholder="Search trends, ads..." className="pl-9 bg-muted/50 border-0" />
            </div>
            <Button variant="ghost" size="icon" className="hover:bg-accent"><Bell className="w-4 h-4" /></Button>
            <Button
              onClick={() => navigate("/ads")}
              className="bg-gradient-primary hover:opacity-90 text-primary-foreground border-0 animate-gradient hidden sm:inline-flex hover:scale-105 transition-transform"
            >
              <Sparkles className="w-4 h-4" /> Generate Ad
            </Button>
          </header>
          <main className="flex-1 overflow-auto">{children}</main>

          {/* Mobile bottom nav */}
          <nav className="lg:hidden sticky bottom-0 z-20 border-t border-border bg-card/90 backdrop-blur-xl flex items-center justify-around py-2">
            {NAV_ITEMS.map((item) => {
              const active = location.pathname.startsWith(item.url);
              return (
                <NavLink
                  key={item.url}
                  to={item.url}
                  className={`flex flex-col items-center gap-0.5 px-2 py-1 rounded-lg transition-colors ${
                    active ? "text-primary" : "text-muted-foreground"
                  }`}
                >
                  <item.icon className="w-5 h-5" />
                  <span className="text-[10px] font-medium">{item.title}</span>
                </NavLink>
              );
            })}
          </nav>
        </div>
      </div>
    </SidebarProvider>
  );
};
