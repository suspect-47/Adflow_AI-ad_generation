import { AppLayout } from "@/components/AppLayout";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Sparkles, TrendingUp, Wand2, LayoutGrid, Users, Compass, Play,
  Database, Zap, Shield, Brain, Gauge, GitBranch, Globe, Layers,
  ArrowRight, CheckCircle2,
} from "lucide-react";
import { Link } from "react-router-dom";
import { NAV_ITEMS } from "@/config/nav";
import { INDUSTRY_LABELS } from "@/services/trends";

const SCRAPED_PLATFORMS = [
  { name: "TikTok", actor: "clockworks/tiktok-hashtag-scraper", note: "Hashtag-driven video scrape, ~8 reels per trending tag" },
  { name: "YouTube Shorts", actor: "streamers/youtube-scraper", note: "Trending discovery + Shorts pull per discovered keyword" },
  { name: "Instagram", actor: "apify/instagram-hashtag-scraper", note: "Reels by hashtag with engagement + caption metadata" },
];

const PIPELINE_STEPS = [
  { icon: Compass, title: "Discover", body: "Per-platform trending actors find the hashtags actually moving in your industry right now." },
  { icon: Database, title: "Scrape", body: "Apify pulls fresh reels with views, likes, comments, captions and hashtags. 10-min server cache keeps it instant." },
  { icon: Brain, title: "Recommend", body: "Client-side scoring weighs industry match, hashtag overlap with your past remixes, engagement, and recency." },
  { icon: Wand2, title: "Generate", body: "Lovable AI fuses 1–5 trends or ads into a single coherent campaign — headline, body, CTA, hero image." },
  { icon: Users, title: "Share", body: "Publish to Community, browse the public Feed, or remix what others made." },
];

const TECH_STACK = [
  { label: "Frontend", value: "React 18 · Vite · TypeScript · Tailwind · shadcn/ui" },
  { label: "Backend", value: "Lovable Cloud (Postgres, Auth, Storage, Edge Functions)" },
  { label: "AI", value: "Lovable AI Gateway — Gemini 2.5, GPT-5, image generation" },
  { label: "Scraping", value: "Apify actors (TikTok, YouTube, Instagram) with 10-minute cache" },
  { label: "State", value: "TanStack Query · React Context (auth, remix cart)" },
  { label: "Auth", value: "Email + Google OAuth · RLS-protected tables · roles in dedicated table" },
];

const STATS = [
  { label: "Industries covered", value: Object.keys(INDUSTRY_LABELS).length.toString() },
  { label: "Scrape platforms", value: "3" },
  { label: "Cache TTL", value: "10 min" },
  { label: "Multi-remix cap", value: "5 items" },
];

export default function About() {
  const explore = NAV_ITEMS.filter((i) => i.group === "explore");
  const create = NAV_ITEMS.filter((i) => i.group === "create");

  return (
    <AppLayout>
      <div className="max-w-5xl mx-auto p-6 sm:p-10 space-y-12 animate-fade-in">
        {/* HERO */}
        <section className="space-y-5 text-center sm:text-left">
          <Badge variant="secondary" className="gap-1.5">
            <Sparkles className="w-3 h-3 text-primary" /> About AdFlow
          </Badge>
          <h1 className="text-4xl sm:text-6xl font-display font-bold leading-[1.05] tracking-tight">
            From scraped trend to{" "}
            <span className="bg-gradient-primary bg-clip-text text-transparent">shipped ad</span>{" "}
            in minutes.
          </h1>
          <p className="text-lg text-muted-foreground max-w-2xl">
            AdFlow watches what's working on TikTok, YouTube Shorts, and Instagram for your industry,
            then turns the highest-signal moments into ad campaigns you can publish, remix, and share.
          </p>
          <div className="flex flex-wrap gap-3 justify-center sm:justify-start pt-2">
            <Button asChild size="lg" className="bg-gradient-primary text-primary-foreground border-0 animate-gradient">
              <Link to="/trends"><TrendingUp className="w-4 h-4 mr-2" /> Browse trends</Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link to="/ads"><Wand2 className="w-4 h-4 mr-2" /> Generate an ad</Link>
            </Button>
          </div>
        </section>

        {/* STATS strip */}
        <section className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {STATS.map((s) => (
            <Card key={s.label} className="p-4 bg-gradient-soft border-primary/10">
              <p className="text-3xl font-display font-bold bg-gradient-primary bg-clip-text text-transparent">{s.value}</p>
              <p className="text-xs text-muted-foreground mt-1">{s.label}</p>
            </Card>
          ))}
        </section>

        {/* WHAT YOU CAN DO — every page */}
        <section className="space-y-5">
          <div>
            <h2 className="text-2xl font-display font-bold">What's inside the app</h2>
            <p className="text-muted-foreground mt-1 text-sm">Every surface you can use today, grouped by purpose.</p>
          </div>

          <div className="space-y-3">
            <p className="text-[10px] uppercase tracking-wider text-muted-foreground/70 font-semibold">Create</p>
            <div className="grid sm:grid-cols-3 gap-3">
              {create.map((item) => (
                <Link to={item.url} key={item.url} className="group">
                  <Card className="p-5 h-full hover:shadow-glow hover:border-primary/40 transition-all">
                    <div className="w-10 h-10 rounded-xl bg-gradient-primary flex items-center justify-center shadow-glow mb-3">
                      <item.icon className="w-5 h-5 text-primary-foreground" />
                    </div>
                    <h3 className="font-display font-semibold flex items-center gap-1 group-hover:text-primary transition-colors">
                      {item.title}
                      <ArrowRight className="w-3.5 h-3.5 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all" />
                    </h3>
                    <p className="text-sm text-muted-foreground mt-1">{item.description}</p>
                  </Card>
                </Link>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <p className="text-[10px] uppercase tracking-wider text-muted-foreground/70 font-semibold">Explore</p>
            <div className="grid sm:grid-cols-3 gap-3">
              {explore.map((item) => (
                <Link to={item.url} key={item.url} className="group">
                  <Card className="p-5 h-full hover:shadow-glow hover:border-primary/40 transition-all">
                    <div className="w-10 h-10 rounded-xl bg-gradient-soft border border-primary/20 flex items-center justify-center mb-3">
                      <item.icon className="w-5 h-5 text-primary" />
                    </div>
                    <h3 className="font-display font-semibold flex items-center gap-1 group-hover:text-primary transition-colors">
                      {item.title}
                      <ArrowRight className="w-3.5 h-3.5 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all" />
                    </h3>
                    <p className="text-sm text-muted-foreground mt-1">{item.description}</p>
                  </Card>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* HOW IT WORKS — pipeline */}
        <section className="space-y-5">
          <div>
            <h2 className="text-2xl font-display font-bold">How AdFlow works</h2>
            <p className="text-muted-foreground mt-1 text-sm">The full pipeline, end to end.</p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {PIPELINE_STEPS.map((step, i) => (
              <Card key={step.title} className="p-4 relative overflow-hidden">
                <div className="absolute top-2 right-3 text-5xl font-display font-bold text-primary/5 leading-none">
                  {i + 1}
                </div>
                <step.icon className="w-5 h-5 text-primary mb-2" />
                <h3 className="font-display font-semibold text-sm">{step.title}</h3>
                <p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">{step.body}</p>
              </Card>
            ))}
          </div>
        </section>

        {/* DATA SOURCES */}
        <section className="space-y-5">
          <div>
            <h2 className="text-2xl font-display font-bold">Where the data comes from</h2>
            <p className="text-muted-foreground mt-1 text-sm">
              Live scrapes via Apify actors. Per-industry, per-platform, cached for 10 minutes so the page is instant on revisit.
            </p>
          </div>
          <div className="space-y-2">
            {SCRAPED_PLATFORMS.map((p) => (
              <Card key={p.name} className="p-4 flex items-start gap-4">
                <div className="w-10 h-10 rounded-xl bg-gradient-primary flex items-center justify-center shrink-0">
                  <Play className="w-4 h-4 text-primary-foreground" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-display font-semibold">{p.name}</h3>
                    <Badge variant="outline" className="font-mono text-[10px]">{p.actor}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">{p.note}</p>
                </div>
              </Card>
            ))}
          </div>
          <div className="flex items-start gap-2 text-xs text-muted-foreground bg-muted/30 rounded-xl p-3">
            <Shield className="w-4 h-4 text-primary shrink-0 mt-0.5" />
            <p>
              Industries supported: <strong className="text-foreground">{Object.values(INDUSTRY_LABELS).join(" · ")}</strong>.
              Each industry uses a tailored seed of fallback hashtags so even cold starts return relevant content.
            </p>
          </div>
        </section>

        {/* TECH STACK */}
        <section className="space-y-5">
          <div>
            <h2 className="text-2xl font-display font-bold">Built on</h2>
            <p className="text-muted-foreground mt-1 text-sm">No magic — just thoughtful pieces wired together.</p>
          </div>
          <Card className="divide-y divide-border">
            {TECH_STACK.map((row) => (
              <div key={row.label} className="grid grid-cols-1 sm:grid-cols-[140px_1fr] gap-2 px-4 py-3">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">{row.label}</p>
                <p className="text-sm">{row.value}</p>
              </div>
            ))}
          </Card>
        </section>

        {/* PRINCIPLES */}
        <section className="space-y-5">
          <div>
            <h2 className="text-2xl font-display font-bold">Design principles</h2>
            <p className="text-muted-foreground mt-1 text-sm">What we optimize for, in order.</p>
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            {[
              { icon: Gauge, title: "Speed of insight", body: "Cached scrapes, parallel actor runs, optimistic UI. The page is never blank." },
              { icon: Layers, title: "Remix, don't restart", body: "Every card has a Remix button. Stack up to 5 inspirations and fuse them into one ad." },
              { icon: Brain, title: "Recommend, don't dump", body: "We rank by industry match, hashtag overlap with your past picks, engagement and recency." },
              { icon: Globe, title: "Public by default (opt-in)", body: "You choose what to share to Community and the Public Feed. Your drafts stay yours." },
              { icon: Zap, title: "AI as a co-author", body: "The AI proposes; you approve. Every generation is editable headline, body, CTA, image." },
              { icon: GitBranch, title: "One source of truth", body: "Nav config, types, design tokens — all centralized so the app stays coherent as it grows." },
            ].map((p) => (
              <Card key={p.title} className="p-4">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-lg bg-accent flex items-center justify-center shrink-0">
                    <p.icon className="w-4 h-4 text-primary" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-display font-semibold text-sm">{p.title}</h3>
                    <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{p.body}</p>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </section>

        {/* ROADMAP */}
        <section className="space-y-5">
          <div>
            <h2 className="text-2xl font-display font-bold">What's next</h2>
            <p className="text-muted-foreground mt-1 text-sm">Honest about what we're working toward.</p>
          </div>
          <Card className="p-5 space-y-3">
            {[
              "Saved trends — bookmark anything from Discover for later",
              "Real comments on Community posts (currently a placeholder)",
              "Scheduled cron pre-warm so every industry's cache is always fresh",
              "Per-user OAuth for posting ads directly to Meta / TikTok Ads Manager",
              "Server-side ranking once trend volume crosses ~500 per industry",
            ].map((item) => (
              <div key={item} className="flex items-start gap-2.5 text-sm">
                <CheckCircle2 className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                <span>{item}</span>
              </div>
            ))}
          </Card>
        </section>

        <Separator />

        {/* CTA */}
        <section className="text-center space-y-4 py-8">
          <h2 className="text-3xl font-display font-bold">Ready to ship your first ad?</h2>
          <p className="text-muted-foreground max-w-md mx-auto">
            Pick a trend, brief the AI, publish. The whole loop fits in a coffee break.
          </p>
          <Button asChild size="lg" className="bg-gradient-primary text-primary-foreground border-0 animate-gradient">
            <Link to="/trends"><Sparkles className="w-4 h-4 mr-2" /> Start with trends</Link>
          </Button>
        </section>
      </div>
    </AppLayout>
  );
}
