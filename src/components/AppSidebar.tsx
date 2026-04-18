import { Sparkles, LogOut } from "lucide-react";
import { NavLink, useLocation } from "react-router-dom";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { useProfile } from "@/hooks/useProfile";
import { useAuth } from "@/contexts/AuthContext";
import { INDUSTRY_LABELS } from "@/services/trends";
import { NAV_GROUPS, NAV_ITEMS } from "@/config/nav";

export const AppSidebar = () => {
  const { state } = useSidebar();
  const collapsed = state === "collapsed";
  const { profile } = useProfile();
  const { signOut } = useAuth();
  const location = useLocation();

  return (
    <Sidebar collapsible="icon" className="border-r border-sidebar-border">
      <SidebarHeader className="p-4">
        <NavLink to="/" className="flex items-center gap-2.5 group">
          <div className="w-9 h-9 rounded-xl bg-gradient-primary flex items-center justify-center shadow-glow shrink-0 group-hover:scale-105 transition-transform">
            <Sparkles className="w-4 h-4 text-primary-foreground" />
          </div>
          {!collapsed && (
            <span className="text-xl font-display font-bold bg-gradient-primary bg-clip-text text-transparent">
              AdFlow
            </span>
          )}
        </NavLink>
      </SidebarHeader>

      <SidebarContent className="px-2">
        {NAV_GROUPS.map((group) => {
          const items = NAV_ITEMS.filter((i) => i.group === group.id);
          return (
            <SidebarGroup key={group.id}>
              {!collapsed && (
                <SidebarGroupLabel className="text-[10px] uppercase tracking-wider text-muted-foreground/70 font-semibold px-3">
                  {group.label}
                </SidebarGroupLabel>
              )}
              <SidebarGroupContent>
                <SidebarMenu>
                  {items.map((item) => {
                    const active = location.pathname.startsWith(item.url);
                    return (
                      <SidebarMenuItem key={item.title}>
                        <SidebarMenuButton
                          asChild
                          tooltip={collapsed ? item.title : undefined}
                          className={`relative ${
                            active
                              ? "bg-sidebar-accent text-sidebar-accent-foreground font-semibold"
                              : ""
                          }`}
                        >
                          <NavLink to={item.url} className="flex items-center gap-3">
                            {active && (
                              <span
                                aria-hidden
                                className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-full bg-gradient-primary"
                              />
                            )}
                            <item.icon className="w-4 h-4 shrink-0" />
                            {!collapsed && <span>{item.title}</span>}
                          </NavLink>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    );
                  })}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          );
        })}
      </SidebarContent>

      <SidebarFooter className="p-3">
        {!collapsed ? (
          <div className="rounded-2xl bg-gradient-soft p-3 border border-sidebar-border">
            <div className="flex items-center gap-3">
              <Avatar className="w-10 h-10 border-2 border-background">
                <AvatarImage src={profile?.avatar_url ?? undefined} />
                <AvatarFallback className="bg-gradient-primary text-primary-foreground text-sm font-bold">
                  {profile?.company_name?.charAt(0).toUpperCase() ?? "U"}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold truncate">{profile?.company_name ?? "Company"}</p>
                <p className="text-xs text-muted-foreground truncate">{profile?.industry ? INDUSTRY_LABELS[profile.industry] : "Free plan"}</p>
              </div>
            </div>
            <Button variant="ghost" size="sm" className="w-full mt-2 justify-start text-muted-foreground hover:text-foreground" onClick={signOut}>
              <LogOut className="w-3.5 h-3.5 mr-2" /> Sign out
            </Button>
          </div>
        ) : (
          <Button variant="ghost" size="icon" onClick={signOut} title="Sign out">
            <LogOut className="w-4 h-4" />
          </Button>
        )}
      </SidebarFooter>
    </Sidebar>
  );
};
