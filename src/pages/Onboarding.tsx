import { useState, useRef, useEffect } from "react";
import { useNavigate, Navigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useProfile } from "@/hooks/useProfile";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { Camera, Loader2, Sparkles, Check, Globe, Palette, Users, TrendingUp } from "lucide-react";
import { z } from "zod";
import { ACME_FOODS_CONTEXT, isAcmeFoods } from "@/lib/demoBrands";

const INDUSTRIES = [
  { value: "technology", label: "Technology" },
  { value: "consumer_products", label: "Consumer Products" },
  { value: "gas_energy", label: "Gas & Energy" },
  { value: "b2b_saas", label: "B2B SaaS" },
  { value: "healthcare", label: "Healthcare" },
  { value: "finance", label: "Finance" },
  { value: "retail", label: "Retail" },
  { value: "media", label: "Media" },
  { value: "education", label: "Education" },
  { value: "other", label: "Other" },
];

const profileSchema = z.object({
  company_name: z.string().trim().min(1, "Company name required").max(120),
  company_email: z.string().trim().email("Invalid email").max(255),
  industry: z.string().min(1, "Pick an industry"),
});

const ENRICH_STEPS = [
  { key: "site", label: "Fetching your website", icon: Globe },
  { key: "brand", label: "Extracting brand voice", icon: Palette },
  { key: "audience", label: "Inferring target audience", icon: Users },
  { key: "trends", label: "Pulling industry trends", icon: TrendingUp },
];

const Onboarding = () => {
  const { user, loading: authLoading } = useAuth();
  const { profile, loading: profileLoading, refetch } = useProfile();
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [companyName, setCompanyName] = useState("");
  const [companyEmail, setCompanyEmail] = useState("");
  const [industry, setIndustry] = useState<string>("");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [enriching, setEnriching] = useState(false);
  const [stepIdx, setStepIdx] = useState(0);
  const [showErrors, setShowErrors] = useState(false);

  // Animate the step pills while enriching
  useEffect(() => {
    if (!enriching) return;
    const t = setInterval(() => {
      setStepIdx((i) => Math.min(i + 1, ENRICH_STEPS.length - 1));
    }, 1400);
    return () => clearInterval(t);
  }, [enriching]);

  // Validation: live-checked
  const validation = profileSchema.safeParse({
    company_name: companyName,
    company_email: companyEmail,
    industry,
  });
  const isValid = validation.success;
  const fieldErrors: Record<string, string> = {};
  if (!validation.success) {
    for (const issue of validation.error.errors) {
      const k = issue.path[0] as string;
      if (!fieldErrors[k]) fieldErrors[k] = issue.message;
    }
  }

  if (authLoading || profileLoading) {
    return <div className="flex min-h-screen items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  }
  if (!user) return <Navigate to="/auth" replace />;
  if (profile?.onboarding_complete) return <Navigate to="/trends" replace />;

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image must be under 5MB");
      return;
    }
    setUploading(true);
    try {
      const ext = file.name.split(".").pop();
      const path = `${user.id}/avatar-${Date.now()}.${ext}`;
      const { error: upErr } = await supabase.storage.from("avatars").upload(path, file, { upsert: true });
      if (upErr) throw upErr;
      const { data } = supabase.storage.from("avatars").getPublicUrl(path);
      setAvatarUrl(data.publicUrl);
      toast.success("Logo uploaded");
    } catch (e: any) {
      toast.error(e.message || "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async () => {
    setShowErrors(true);
    if (!isValid) {
      toast.error(validation.error?.errors[0]?.message || "Please complete all fields");
      return;
    }
    setSaving(true);
    try {
      // Acme demo seed: pre-populate company_context for instant demo
      const seedAcme = isAcmeFoods(companyName, companyEmail);
      const updatePayload: any = {
        company_name: companyName.trim(),
        company_email: companyEmail.trim(),
        industry: industry as any,
        avatar_url: avatarUrl || (seedAcme ? ACME_FOODS_CONTEXT.logo_url : null),
        onboarding_complete: true,
      };
      if (seedAcme) {
        updatePayload.company_context = ACME_FOODS_CONTEXT;
        updatePayload.website_url = `https://${ACME_FOODS_CONTEXT.domain}`;
      }

      const { error } = await supabase
        .from("profiles")
        .update(updatePayload)
        .eq("id", user.id);
      if (error) throw error;

      // 2. Kick off enrichment with visible progress (skip for Acme — already seeded)
      setSaving(false);
      setEnriching(true);
      setStepIdx(0);

      if (!seedAcme) {
        try {
          await supabase.functions.invoke("enrich-company", {
            body: {
              company_name: companyName.trim(),
              company_email: companyEmail.trim(),
              industry,
            },
          });
        } catch (e) {
          console.error("Enrichment failed (non-blocking):", e);
        }
      } else {
        // Brief delay so the loading screen feels real for the demo
        await new Promise((r) => setTimeout(r, 2200));
      }

      await refetch();
      toast.success("Profile complete! Welcome to AdFlow.");
      navigate("/trends");
    } catch (e: any) {
      toast.error(e.message || "Save failed");
      setSaving(false);
      setEnriching(false);
    }
  };

  if (enriching) {
    return (
      <div className="min-h-screen bg-gradient-soft flex items-center justify-center p-4">
        <Card className="w-full max-w-lg p-10 shadow-elegant text-center animate-fade-in">
          <div className="w-16 h-16 mx-auto mb-6 rounded-2xl bg-gradient-primary flex items-center justify-center animate-pulse">
            <Sparkles className="w-8 h-8 text-primary-foreground" />
          </div>
          <h2 className="text-2xl font-display font-bold mb-2">Analyzing your brand…</h2>
          <p className="text-muted-foreground mb-8">
            Setting up personalized trends and ad recommendations for {companyName}.
          </p>
          <div className="space-y-3 text-left">
            {ENRICH_STEPS.map((step, i) => {
              const Icon = step.icon;
              const done = i < stepIdx;
              const active = i === stepIdx;
              return (
                <div
                  key={step.key}
                  className={`flex items-center gap-3 p-3 rounded-lg border transition-all ${
                    active ? "border-primary bg-primary/5" : done ? "border-border bg-muted/30" : "border-border opacity-50"
                  }`}
                >
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                    done ? "bg-primary text-primary-foreground" : active ? "bg-primary/20 text-primary" : "bg-muted text-muted-foreground"
                  }`}>
                    {done ? <Check className="w-4 h-4" /> : active ? <Loader2 className="w-4 h-4 animate-spin" /> : <Icon className="w-4 h-4" />}
                  </div>
                  <span className={`text-sm ${active ? "font-medium" : ""}`}>{step.label}</span>
                </div>
              );
            })}
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-soft flex items-center justify-center p-4 py-12">
      <div className="w-full max-w-xl">
        <div className="text-center mb-6 animate-fade-in">
          <div className="inline-flex items-center gap-2 mb-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-primary flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-primary-foreground" />
            </div>
            <span className="text-2xl font-display font-bold">AdFlow</span>
          </div>
          <h1 className="text-3xl font-display font-bold">Set up your company</h1>
          <p className="text-muted-foreground mt-2">We need these details before you can use AdFlow.</p>
        </div>

        <Card className="p-8 shadow-elegant animate-fade-in">
          <div className="flex flex-col items-center mb-6">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="relative group"
              disabled={uploading}
            >
              <Avatar className="w-24 h-24 border-4 border-background shadow-card">
                <AvatarImage src={avatarUrl ?? undefined} />
                <AvatarFallback className="bg-gradient-primary text-primary-foreground text-2xl font-bold">
                  {companyName.charAt(0).toUpperCase() || "?"}
                </AvatarFallback>
              </Avatar>
              <div className="absolute inset-0 rounded-full bg-foreground/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                {uploading ? <Loader2 className="w-6 h-6 text-white animate-spin" /> : <Camera className="w-6 h-6 text-white" />}
              </div>
            </button>
            <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleAvatarUpload} />
            <p className="text-xs text-muted-foreground mt-2">Click to upload a logo (or we'll auto-fetch one)</p>
          </div>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Company name <span className="text-destructive">*</span></Label>
              <Input
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="Acme Foods Inc."
                aria-invalid={showErrors && !!fieldErrors.company_name}
              />
              {showErrors && fieldErrors.company_name && (
                <p className="text-xs text-destructive">{fieldErrors.company_name}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label>Official company email <span className="text-destructive">*</span></Label>
              <Input
                type="email"
                value={companyEmail}
                onChange={(e) => setCompanyEmail(e.target.value)}
                placeholder="hello@acme.com"
                aria-invalid={showErrors && !!fieldErrors.company_email}
              />
              {showErrors && fieldErrors.company_email ? (
                <p className="text-xs text-destructive">{fieldErrors.company_email}</p>
              ) : (
                <p className="text-xs text-muted-foreground">We use your domain to auto-fetch your logo and brand info.</p>
              )}
            </div>
            <div className="space-y-2">
              <Label>Industry <span className="text-destructive">*</span></Label>
              <Select value={industry} onValueChange={setIndustry}>
                <SelectTrigger aria-invalid={showErrors && !!fieldErrors.industry}><SelectValue placeholder="Select your industry" /></SelectTrigger>
                <SelectContent>
                  {INDUSTRIES.map((i) => (
                    <SelectItem key={i.value} value={i.value}>{i.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {showErrors && fieldErrors.industry && (
                <p className="text-xs text-destructive">{fieldErrors.industry}</p>
              )}
            </div>

            <Button
              className="w-full bg-gradient-primary text-primary-foreground border-0 animate-gradient mt-4"
              onClick={handleSubmit}
              disabled={saving || !isValid}
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : "Continue to AdFlow"}
            </Button>
            {!isValid && (
              <p className="text-xs text-center text-muted-foreground">
                Fill in all required fields to continue.
              </p>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
};

export default Onboarding;
