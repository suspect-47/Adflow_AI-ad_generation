import { ReactNode } from "react";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/AppSidebar";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Bell, Search, Sparkles } from "lucide-react";
import { useLocation } from "react-router-dom";

const titles: Record<string, string> = {
  "/trends": "Trends",
  "/ads": "Generate Ad",
};

export const AppLayout = ({ children }: { children: ReactNode }) => {
  const location = useLocation();
  const title = titles[location.pathname] ?? "Dashboard";

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full bg-background">
        <AppSidebar />
        <div className="flex-1 flex flex-col min-w-0">
          <header className="h-16 border-b border-border bg-card/50 backdrop-blur-xl flex items-center px-4 gap-3 sticky top-0 z-20">
            <SidebarTrigger />
            <div className="hidden md:flex items-center text-sm text-muted-foreground gap-2">
              <span>AdFlow</span>
              <span>/</span>
              <span className="text-foreground font-medium">{title}</span>
            </div>
            <div className="flex-1" />
            <div className="relative hidden lg:block w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input placeholder="Search trends, ads..." className="pl-9 bg-muted/50 border-0" />
            </div>
            <Button variant="ghost" size="icon"><Bell className="w-4 h-4" /></Button>
            <Button className="bg-gradient-primary hover:opacity-90 text-primary-foreground border-0 animate-gradient hidden sm:inline-flex">
              <Sparkles className="w-4 h-4" /> Get AI Insight
            </Button>
          </header>
          <main className="flex-1 overflow-auto">{children}</main>
        </div>
      </div>
    </SidebarProvider>
  );
};
