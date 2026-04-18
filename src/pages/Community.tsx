// Twitter-clone style community feed where published ads appear as posts.
import { useEffect, useMemo, useState } from "react";
import { AppLayout } from "@/components/AppLayout";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Heart, MessageCircle, Repeat2, Share2, Sparkles, Loader2, BadgeCheck, Wand2, ImageOff } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { useRemixCart } from "@/contexts/RemixCartContext";

interface Post {
  id: string;
  user_id: string;
  headline: string | null;
  body: string | null;
  cta: string | null;
  image_url: string | null;
  like_count: number;
  created_at: string;
  author_name: string;
  author_handle: string;
  author_avatar: string | null;
}

const Community = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { has, toggle } = useRemixCart();
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [liked, setLiked] = useState<Record<string, boolean>>({});
  const [reposted, setReposted] = useState<Record<string, boolean>>({});
  const [tab, setTab] = useState<"for-you" | "following">("for-you");

  const remixPost = (post: Post) => {
    sessionStorage.setItem(
      "adflow_remix_ad",
      JSON.stringify({
        id: post.id,
        headline: post.headline,
        body: post.body,
        cta: post.cta,
        image_url: post.image_url,
      })
    );
    if (user) {
      toast.success(`Remixing "${post.headline ?? "this ad"}"...`);
      navigate("/ads");
    } else {
      navigate("/auth");
    }
  };

  useEffect(() => {
    (async () => {
      const { data: ads, error } = await supabase
        .from("generated_ads")
        .select("id, user_id, headline, body, cta, image_url, like_count, created_at")
        .eq("is_public", true)
        .order("created_at", { ascending: false })
        .limit(50);

      if (error) {
        toast.error("Couldn't load community feed");
        setLoading(false);
        return;
      }

      const userIds = Array.from(new Set((ads ?? []).map((a) => a.user_id)));
      const { data: profiles } = await supabase
        .from("profiles")
        .select("id, company_name, company_email, avatar_url")
        .in("id", userIds.length ? userIds : ["00000000-0000-0000-0000-000000000000"]);

      const profileMap = new Map((profiles ?? []).map((p) => [p.id, p]));

      const enriched: Post[] = (ads ?? []).map((a) => {
        const p = profileMap.get(a.user_id);
        const name = p?.company_name || p?.company_email?.split("@")[0] || "Anonymous";
        const handle = (p?.company_email?.split("@")[0] || name).toLowerCase().replace(/[^a-z0-9]/g, "");
        return {
          ...a,
          author_name: name,
          author_handle: handle || "anon",
          author_avatar: p?.avatar_url ?? null,
        };
      });

      setPosts(enriched);
      setLoading(false);
    })();
  }, []);

  const visiblePosts = useMemo(() => posts, [posts]);

  const toggleLike = async (post: Post) => {
    const isLiked = !liked[post.id];
    setLiked((p) => ({ ...p, [post.id]: isLiked }));
    setPosts((p) => p.map((x) => x.id === post.id ? { ...x, like_count: x.like_count + (isLiked ? 1 : -1) } : x));
  };

  const repost = (post: Post) => {
    const next = !reposted[post.id];
    setReposted((p) => ({ ...p, [post.id]: next }));
    toast.success(next ? "Reposted" : "Repost removed");
  };

  const share = async (post: Post) => {
    const url = `${window.location.origin}/community#${post.id}`;
    if (navigator.share) {
      try { await navigator.share({ title: post.headline ?? "Ad", url }); } catch {}
    } else {
      navigator.clipboard.writeText(url);
      toast.success("Link copied");
    }
  };

  const timeAgo = (iso: string) => {
    const diff = Date.now() - new Date(iso).getTime();
    const m = Math.floor(diff / 60000);
    if (m < 1) return "now";
    if (m < 60) return `${m}m`;
    const h = Math.floor(m / 60);
    if (h < 24) return `${h}h`;
    const d = Math.floor(h / 24);
    return `${d}d`;
  };

  return (
    <AppLayout>
      <div className="max-w-2xl mx-auto border-x border-border min-h-screen">
        {/* Sticky header with tabs */}
        <div className="sticky top-16 z-10 bg-card/80 backdrop-blur-xl border-b border-border">
          <div className="p-4 flex items-start justify-between gap-3">
            <div>
              <h1 className="text-xl font-display font-bold">Community</h1>
              <p className="text-xs text-muted-foreground mt-0.5">See what other marketers are shipping — like, remix, and share.</p>
            </div>
            <Badge variant="secondary" className="gap-1 shrink-0">
              <Sparkles className="w-3 h-3" /> {posts.length} posts
            </Badge>
          </div>
          <div className="flex">
            {(["for-you", "following"] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`flex-1 py-3 text-sm font-medium transition-colors relative hover:bg-accent/50 ${
                  tab === t ? "text-foreground" : "text-muted-foreground"
                }`}
              >
                {t === "for-you" ? "For you" : "Following"}
                {tab === t && (
                  <span className="absolute bottom-0 left-1/2 -translate-x-1/2 h-1 w-12 rounded-full bg-gradient-primary" />
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Composer */}
        {user && (
          <div className="p-4 border-b border-border flex gap-3">
            <Avatar className="w-10 h-10">
              <AvatarFallback className="bg-gradient-primary text-primary-foreground text-xs">
                {(user.email ?? "U")[0].toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1">
              <Link to="/ads" className="block text-muted-foreground text-lg py-2 hover:text-foreground transition-colors">
                What's your next ad about?
              </Link>
              <div className="flex justify-end mt-2">
                <Button asChild size="sm" className="bg-gradient-primary text-primary-foreground border-0 rounded-full">
                  <Link to="/ads"><Wand2 className="w-3.5 h-3.5 mr-1" /> Generate Ad</Link>
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Feed */}
        {loading ? (
          <div className="flex items-center justify-center py-24">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
          </div>
        ) : visiblePosts.length === 0 ? (
          <Card className="m-4 p-12 text-center border-dashed">
            <Sparkles className="w-10 h-10 mx-auto mb-3 text-muted-foreground" />
            <h2 className="text-xl font-display font-semibold">No posts yet</h2>
            <p className="text-muted-foreground mt-1 mb-4">Be the first to publish an ad to the community.</p>
            <Button asChild className="bg-gradient-primary text-primary-foreground border-0">
              <Link to="/ads">Generate an ad</Link>
            </Button>
          </Card>
        ) : (
          <div>
            {visiblePosts.map((post) => (
              <article
                key={post.id}
                id={post.id}
                className="px-4 py-3 border-b border-border hover:bg-accent/20 transition-colors cursor-pointer"
              >
                <div className="flex gap-3">
                  <Avatar className="w-10 h-10 shrink-0">
                    {post.author_avatar && <AvatarImage src={post.author_avatar} alt={post.author_name} />}
                    <AvatarFallback className="bg-gradient-primary text-primary-foreground text-xs">
                      {post.author_name[0]?.toUpperCase() ?? "A"}
                    </AvatarFallback>
                  </Avatar>

                  <div className="flex-1 min-w-0">
                    {/* Author row */}
                    <div className="flex items-center gap-1 text-sm flex-wrap">
                      <span className="font-semibold truncate">{post.author_name}</span>
                      <BadgeCheck className="w-4 h-4 text-primary shrink-0" />
                      <span className="text-muted-foreground truncate">@{post.author_handle}</span>
                      <span className="text-muted-foreground">·</span>
                      <span className="text-muted-foreground">{timeAgo(post.created_at)}</span>
                      <div className="ml-auto" onClick={(e) => e.stopPropagation()}>
                        <Checkbox
                          checked={has(`ad-${post.id}`)}
                          onCheckedChange={() =>
                            toggle({
                              kind: "ad",
                              id: `ad-${post.id}`,
                              title: post.headline ?? "Ad",
                              thumbnail: post.image_url,
                              body: post.body,
                              cta: post.cta,
                            })
                          }
                          aria-label="Select for batch remix"
                        />
                      </div>
                    </div>

                    {/* Content */}
                    {post.headline && (
                      <p className="font-display font-semibold text-base mt-0.5 leading-snug">{post.headline}</p>
                    )}
                    {post.body && (
                      <p className="text-sm text-foreground/90 mt-1 leading-relaxed whitespace-pre-line">{post.body}</p>
                    )}
                    {post.cta && (
                      <p className="text-sm text-primary font-medium mt-1">{post.cta} →</p>
                    )}

                    {/* Image */}
                    {post.image_url ? (
                      <div className="mt-3 rounded-2xl overflow-hidden border border-border">
                        <img
                          src={post.image_url}
                          alt={post.headline ?? ""}
                          className="w-full max-h-[500px] object-cover"
                          loading="lazy"
                        />
                      </div>
                    ) : null}

                    {/* Actions */}
                    <div className="flex items-center justify-between mt-3 max-w-md text-muted-foreground">
                      <ActionBtn
                        icon={<MessageCircle className="w-4 h-4" />}
                        label="0"
                        hoverColor="hover:text-primary hover:bg-primary/10"
                        onClick={(e) => { e.stopPropagation(); toast("Comments coming soon"); }}
                      />
                      <ActionBtn
                        icon={<Repeat2 className="w-4 h-4" />}
                        label={reposted[post.id] ? "1" : "0"}
                        active={reposted[post.id]}
                        activeColor="text-emerald-500"
                        hoverColor="hover:text-emerald-500 hover:bg-emerald-500/10"
                        onClick={(e) => { e.stopPropagation(); repost(post); }}
                      />
                      <ActionBtn
                        icon={<Heart className={`w-4 h-4 ${liked[post.id] ? "fill-current" : ""}`} />}
                        label={String(post.like_count)}
                        active={liked[post.id]}
                        activeColor="text-destructive"
                        hoverColor="hover:text-destructive hover:bg-destructive/10"
                        onClick={(e) => { e.stopPropagation(); toggleLike(post); }}
                      />
                      <ActionBtn
                        icon={<Share2 className="w-4 h-4" />}
                        label=""
                        hoverColor="hover:text-primary hover:bg-primary/10"
                        onClick={(e) => { e.stopPropagation(); share(post); }}
                      />
                      <button
                        onClick={(e) => { e.stopPropagation(); remixPost(post); }}
                        className="ml-auto inline-flex items-center gap-1 px-3 h-8 rounded-full bg-gradient-primary text-primary-foreground text-xs font-semibold shadow-glow hover:opacity-90 transition-opacity"
                      >
                        <Wand2 className="w-3.5 h-3.5" /> Remix
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
};

const ActionBtn = ({
  icon, label, onClick, active, activeColor, hoverColor,
}: {
  icon: React.ReactNode;
  label: string;
  onClick: (e: React.MouseEvent) => void;
  active?: boolean;
  activeColor?: string;
  hoverColor?: string;
}) => (
  <button
    onClick={onClick}
    className={`group flex items-center gap-1 -ml-2 transition-colors ${active ? activeColor : ""}`}
  >
    <span className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${hoverColor ?? ""}`}>
      {icon}
    </span>
    {label && <span className="text-xs">{label}</span>}
  </button>
);

export default Community;
