import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { ProtectedRoute, useProfile } from "@/hooks/useProfile";
import { RemixCartProvider } from "@/contexts/RemixCartContext";
import { RemixCartBar } from "@/components/RemixCartBar";
import Auth from "./pages/Auth";
import Onboarding from "./pages/Onboarding";
import Trends from "./pages/Trends";
import GenerateAd from "./pages/GenerateAd";
import MyAds from "./pages/MyAds";
import NotFound from "./pages/NotFound";
import Feed from "./pages/Feed";
import Discover from "./pages/Discover";
import About from "./pages/About";
import Analytics from "./pages/Analytics";
import Competitors from "./pages/Competitors";

const queryClient = new QueryClient();

const RootRedirect = () => {
  const { user, loading: authLoading } = useAuth();
  const { profile, loading: profileLoading } = useProfile();
  if (authLoading || (user && profileLoading)) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }
  if (user && !profile?.onboarding_complete) return <Navigate to="/onboarding" replace />;
  return <Navigate to="/feed" replace />;
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <RemixCartProvider>
            <Routes>
              <Route path="/" element={<RootRedirect />} />
              <Route path="/feed" element={<Feed />} />
              <Route path="/auth" element={<Auth />} />
              <Route path="/onboarding" element={<Onboarding />} />
              <Route path="/trends" element={<ProtectedRoute><Trends /></ProtectedRoute>} />
              <Route path="/discover" element={<ProtectedRoute><Discover /></ProtectedRoute>} />
              <Route path="/community" element={<Navigate to="/discover?tab=community" replace />} />
              <Route path="/ads" element={<ProtectedRoute><GenerateAd /></ProtectedRoute>} />
              <Route path="/my-ads" element={<ProtectedRoute><MyAds /></ProtectedRoute>} />
              <Route path="/analytics" element={<ProtectedRoute><Analytics /></ProtectedRoute>} />
              <Route path="/competitors" element={<ProtectedRoute><Competitors /></ProtectedRoute>} />
              <Route path="/about" element={<About />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
            <RemixCartBar />
          </RemixCartProvider>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
