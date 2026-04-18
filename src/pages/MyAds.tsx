// "My Ads" — gallery of the signed-in user's generated ads with publish/unpublish + delete.
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Loader2, Trash2, Wand2, Globe, Lock, Heart, ImageOff } from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { celebratePublish } from "@/components/PublishCelebration";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

interface Ad {
  id: string;
  headline: string | null;
  body: string | null;
  cta: string | null;
  image_url: string | null;
  is_public: boolean;
  like_count: number;
  created_at: string;
}

const MyAds = () => {
  const { user } = useAuth();
  const [ads, setAds] = useState<Ad[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data, error } = await supabase
        .from("generated_ads")
        .select("id, headline, body, cta, image_url, is_public, like_count, created_at")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });
      if (error) toast.error(error.message);
      setAds(data ?? []);
      setLoading(false);
    })();
  }, [user]);

  const togglePublish = async (ad: Ad) => {
    const next = !ad.is_public;
    setAds((p) => p.map((a) => a.id === ad.id ? { ...a, is_public: next } : a));
    const { error } = await supabase
      .from("generated_ads")
      .update({ is_public: next })
      .eq("id", ad.id);
    if (error) {
      toast.error(error.message);
      setAds((p) => p.map((a) => a.id === ad.id ? { ...a, is_public: !next } : a));
      return;
    }
    if (next) {
      celebratePublish();
      toast.success("Live in the community 🎉", {
        action: {
          label: "View",
          onClick: () => window.open("/community", "_blank"),
        },
      });
    } else {
      toast.success("Unpublished");
    }
  };

  const removeAd = async (id: string) => {
    const { error } = await supabase.from("generated_ads").delete().eq("id", id);
    if (error) return toast.error(error.message);
    setAds((p) => p.filter((a) => a.id !== id));
    toast.success("Ad deleted");
  };

  return (
    <AppLayout>
      <div className="max-w-7xl mx-auto p-6 sm:p-10 space-y-8">
        <header className="flex items-end justify-between flex-wrap gap-4">
          <div>
            <h1 className="text-3xl sm:text-4xl font-display font-bold">My Ads</h1>
            <p className="text-muted-foreground mt-1">
              {ads.length} ad{ads.length === 1 ? "" : "s"} · {ads.filter((a) => a.is_public).length} public
            </p>
          </div>
          <Button asChild className="bg-gradient-primary text-primary-foreground border-0">
            <Link to="/ads"><Wand2 className="w-4 h-4 mr-2" /> Generate new ad</Link>
          </Button>
        </header>

        {loading ? (
          <div className="flex items-center justify-center py-24">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
          </div>
        ) : ads.length === 0 ? (
          <Card className="p-12 text-center border-dashed">
            <Wand2 className="w-10 h-10 mx-auto mb-3 text-muted-foreground" />
            <h2 className="text-xl font-display font-semibold">No ads yet</h2>
            <p className="text-muted-foreground mt-1">Generate your first ad and it'll show up here.</p>
            <Button asChild className="mt-4 bg-gradient-primary text-primary-foreground border-0">
              <Link to="/ads">Create an ad</Link>
            </Button>
          </Card>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {ads.map((ad) => (
              <Card key={ad.id} className="overflow-hidden flex flex-col group hover:shadow-lg transition">
                <div className="aspect-square bg-muted relative overflow-hidden">
                  {ad.image_url ? (
                    <img
                      src={ad.image_url}
                      alt={ad.headline ?? ""}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                      <ImageOff className="w-10 h-10" />
                    </div>
                  )}
                  <Badge
                    variant={ad.is_public ? "default" : "secondary"}
                    className={`absolute top-3 left-3 ${ad.is_public ? "bg-gradient-primary border-0" : ""}`}
                  >
                    {ad.is_public ? <><Globe className="w-3 h-3 mr-1" /> Public</> : <><Lock className="w-3 h-3 mr-1" /> Private</>}
                  </Badge>
                  {ad.is_public && (
                    <Badge variant="secondary" className="absolute top-3 right-3 backdrop-blur-md">
                      <Heart className="w-3 h-3 mr-1" /> {ad.like_count}
                    </Badge>
                  )}
                </div>

                <div className="p-4 flex-1 flex flex-col gap-3">
                  <h3 className="font-display font-semibold line-clamp-2">{ad.headline ?? "Untitled"}</h3>
                  {ad.body && <p className="text-sm text-muted-foreground line-clamp-2">{ad.body}</p>}
                  {ad.cta && <p className="text-xs font-semibold text-primary">CTA: {ad.cta}</p>}

                  <div className="flex items-center justify-between pt-3 mt-auto border-t">
                    <label className="flex items-center gap-2 text-sm cursor-pointer">
                      <Switch checked={ad.is_public} onCheckedChange={() => togglePublish(ad)} />
                      <span className="text-muted-foreground">Publish</span>
                    </label>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive">
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Delete this ad?</AlertDialogTitle>
                          <AlertDialogDescription>This can't be undone.</AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction onClick={() => removeAd(ad.id)} className="bg-destructive">Delete</AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
};

export default MyAds;
