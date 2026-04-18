import { AppLayout } from "@/components/AppLayout";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Sparkles, TrendingUp, Wand2, Users, Compass, Play,
  Zap, Shield, Brain, Gauge, Globe, Layers,
  ArrowRight, CheckCircle2, Clock, Target, Rocket,
} from "lucide-react";
import { Link } from "react-router-dom";
import { NAV_ITEMS } from "@/config/nav";
import { INDUSTRY_LABELS } from "@/services/trends";

const SCRAPED_PLATFORMS = [
  { name: "TikTok", actor: "clockworks/tiktok-hashtag-scraper", note: "Hashtag-driven video scrape, ~8 reels per trending tag" },
  { name: "YouTube Shorts", actor: "streamers/youtube-scraper", note: "Trending discovery + Shorts pull per discovered keyword" },
  { name: "Instagram", actor: "apify/instagram-hashtag-scraper", note: "Reels by hashtag with engagement + caption metadata" },
];

const TECH_STACK = [
  { label: "Frontend", value: "React 18 · Vite · TypeScript · Tailwind · shadcn/ui" },
  { label: "Backend", value: "Lovable Cloud (Postgres, Auth, Storage, Edge Functions)" },
  { label: "AI", value: "Lovable AI Gateway — Gemini 2.5, GPT-5, image generation" },
  { label: "Social scraping", value: "Apify actors (TikTok, YouTube, Instagram) with 10-minute cache" },
  { label: "Web scraping", value: "Firecrawl — scrapes your company site at onboarding to infer brand context" },
  { label: "News", value: "NewsAPI — pulls recent press for company context enrichment" },
  { label: "State", value: "TanStack Query · React Context (auth, remix cart)" },
  { label: "Auth", value: "Email + Google OAuth · RLS-protected tables · roles in dedicated table" },
];

const STATS = [
  { label: "Industries covered", value: Object.keys(INDUSTRY_LABELS).length.toString() },
  { label: "Scrape platforms", value: "3" },
  { label: "Cache TTL", value: "10 min" },
  { label: "Multi-remix cap", value: "5 items" },
];

const STORY_BEATS = [
  {
    time: "00:00",
    icon: Target,
    title: "You tell us your world",
    body: "Pick your industry on signup — one of " + Object.keys(INDUSTRY_LABELS).length + " curated verticals like Technology, Consumer Products, Healthcare, Finance, or Retail. Everything downstream is filtered through that lens.",
  },
  {
    time: "00:30",
    icon: Compass,
    title: "Our scrapers go to work",
    body: "Three Apify actors fan out in parallel — TikTok, YouTube Shorts, and Instagram Reels — pulling what's hot for *your* industry right now. Not last week. Not generic top-10 lists. Today's signal.",
  },
  {
    time: "01:30",
    icon: Brain,
    title: "The recommender ranks it for you",
    body: "Client-side scoring weighs four things: industry match, hashtag overlap with what you've remixed before, engagement velocity (likes + comments per view), and recency. The top of your feed is *yours*, not everyone's.",
  },
  {
    time: "02:30",
    icon: Wand2,
    title: "You remix — alone or in stacks of five",
    body: "Hit Remix on any trend or any past ad. Stack up to 5 inspirations in the Remix Cart. Lovable AI fuses them into one coherent campaign: headline, body copy, CTA, and a generated hero image — all editable.",
  },
  {
    time: "04:00",
    icon: Rocket,
    title: "You ship",
    body: "Save it to My Ads. Publish it to Community for fellow marketers to remix. Push it to the Public Feed where anyone can browse and learn. Your loop is done.",
  },
];

export default function About() {
  const explore = NAV_ITEMS.filter((i) => i.group === "explore");
  const create = NAV_ITEMS.filter((i) => i.group === "create");

  return (
    <AppLayout>
      <div className="max-w-4xl mx-auto p-6 sm:p-10 space-y-16 animate-fade-in">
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
          <p className="text-lg text-muted-foreground max-w-2xl leading-relaxed">
            AdFlow watches what's working on TikTok, YouTube Shorts, and Instagram for your industry —
            then turns the highest-signal moments into ad campaigns you can publish, remix, and share.
            Think of it as a creative co-pilot that already did the research.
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

        {/* STATS */}
        <section className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {STATS.map((s) => (
            <Card key={s.label} className="p-4 bg-gradient-soft border-primary/10">
              <p className="text-3xl font-display font-bold bg-gradient-primary bg-clip-text text-transparent">{s.value}</p>
              <p className="text-xs text-muted-foreground mt-1">{s.label}</p>
            </Card>
          ))}
        </section>

        {/* THE PROBLEM */}
        <section className="space-y-4">
          <Badge variant="outline" className="text-xs">Chapter 1</Badge>
          <h2 className="text-3xl font-display font-bold">Why we built AdFlow</h2>
          <div className="space-y-4 text-muted-foreground leading-relaxed">
            <p>
              Marketers today are drowning. TikTok, Reels, and Shorts collectively push out
              <strong className="text-foreground"> millions of new videos every single day</strong>, and
              the half-life of a trend is measured in hours — not weeks. By Friday, the sound that exploded on
              Tuesday is already a meme of itself.
            </p>
            <p>
              Small marketing teams can't watch every platform 24/7. Agencies charge a fortune to do it for you.
              And by the time you've manually spotted something worth riffing on, it's saturated — every brand in
              your category is already running the same joke.
            </p>
            <p className="text-foreground">
              The tools that exist are either dashboards that dump data on you, or generic ad generators that hallucinate
              a campaign from a blank prompt. Neither one actually solves the problem: <em>turning live cultural signal
              into a publishable ad before the moment is gone.</em>
            </p>
          </div>
        </section>

        {/* THE INSIGHT */}
        <section className="space-y-4">
          <Badge variant="outline" className="text-xs">Chapter 2</Badge>
          <h2 className="text-3xl font-display font-bold">What if your ads started where culture is?</h2>
          <Card className="p-6 bg-gradient-soft border-primary/20">
            <p className="text-lg leading-relaxed">
              The best-performing ads of the last three years didn't come from briefs. They came from creative teams
              who saw something resonating on social and remixed it — fast — into something on-brand. AdFlow turns that
              instinct into a workflow: <strong className="text-foreground">scrape what's working, rank what fits, remix
              what inspires, ship what's ready.</strong>
            </p>
          </Card>
        </section>

        {/* THE STORY OF ONE AD */}
        <section className="space-y-6">
          <div>
            <Badge variant="outline" className="text-xs mb-3">Chapter 3</Badge>
            <h2 className="text-3xl font-display font-bold">From hashtag to headline in 4 minutes</h2>
            <p className="text-muted-foreground mt-2">A walkthrough of one full loop, told in real time.</p>
          </div>
          <div className="space-y-3">
            {STORY_BEATS.map((beat) => (
              <Card key={beat.time} className="p-5 flex gap-4 items-start hover:border-primary/30 transition-colors">
                <div className="flex flex-col items-center gap-1 shrink-0 w-16">
                  <div className="w-12 h-12 rounded-2xl bg-gradient-primary flex items-center justify-center shadow-glow">
                    <beat.icon className="w-5 h-5 text-primary-foreground" />
                  </div>
                  <div className="flex items-center gap-1 text-[10px] font-mono text-muted-foreground">
                    <Clock className="w-2.5 h-2.5" />
                    {beat.time}
                  </div>
                </div>
                <div className="flex-1 min-w-0 pt-1">
                  <h3 className="font-display font-semibold text-base">{beat.title}</h3>
                  <p className="text-sm text-muted-foreground mt-1.5 leading-relaxed">{beat.body}</p>
                </div>
              </Card>
            ))}
          </div>
        </section>

        {/* DIFFERENTIATORS */}
        <section className="space-y-6">
          <div>
            <Badge variant="outline" className="text-xs mb-3">Chapter 4</Badge>
            <h2 className="text-3xl font-display font-bold">What makes AdFlow different</h2>
            <p className="text-muted-foreground mt-2">Three things, in order of how much they matter.</p>
          </div>

          <div className="space-y-5">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Brain className="w-5 h-5 text-primary" />
                <h3 className="font-display font-semibold text-lg">Recommendation, not a firehose</h3>
              </div>
              <p className="text-muted-foreground leading-relaxed pl-7">
                Most trend tools dump 500 videos in a grid and call it a day. AdFlow scores every scraped trend on four
                axes — <strong className="text-foreground">industry match, hashtag overlap with your remix history,
                engagement velocity, and recency</strong> — so the top of the page is the trend most likely to convert
                for *you*, not the most viral trend overall.
              </p>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Layers className="w-5 h-5 text-primary" />
                <h3 className="font-display font-semibold text-lg">Remix-first, not blank-page</h3>
              </div>
              <p className="text-muted-foreground leading-relaxed pl-7">
                Every card on every page has a Remix button. Stack up to <strong className="text-foreground">five
                inspirations</strong> — trends, past ads, community posts, anything — into the Remix Cart, and AdFlow
                fuses them into one coherent campaign. You're never starting from a blinking cursor; you're always
                starting from something that already worked.
              </p>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Zap className="w-5 h-5 text-primary" />
                <h3 className="font-display font-semibold text-lg">Live data, cached smart</h3>
              </div>
              <p className="text-muted-foreground leading-relaxed pl-7">
                Three Apify actors run in parallel against TikTok, YouTube, and Instagram. Results land in a
                <strong className="text-foreground"> 10-minute server-side cache</strong>, so first-load is fresh and
                every revisit is instant. The page is never blank, and the data is never stale.
              </p>
            </div>
          </div>
        </section>

        {/* WHERE WE LISTEN */}
        <section className="space-y-5">
          <div>
            <Badge variant="outline" className="text-xs mb-3">Chapter 5</Badge>
            <h2 className="text-3xl font-display font-bold">Where we listen</h2>
            <p className="text-muted-foreground mt-2">
              Three live scrapers, one industry filter, zero waiting.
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
              Each one ships with a tailored seed of fallback hashtags, so even cold starts return relevant content.
            </p>
          </div>
        </section>

        {/* APP TOUR */}
        <section className="space-y-6">
          <div>
            <Badge variant="outline" className="text-xs mb-3">Chapter 6</Badge>
            <h2 className="text-3xl font-display font-bold">Every room in the house</h2>
            <p className="text-muted-foreground mt-2">
              The full app, grouped by what you came here to do. The new <strong className="text-foreground">Competitors</strong> page even benchmarks you against Fortune 500 rivals — scraping their homepages with Firecrawl, pulling fresh news, and synthesizing differentiation tips. Click any card to jump in.
            </p>
          </div>

          <div className="space-y-3">
            <p className="text-[10px] uppercase tracking-wider text-muted-foreground/70 font-semibold">Create — make new things</p>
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
            <p className="text-[10px] uppercase tracking-wider text-muted-foreground/70 font-semibold">Explore — see what's out there</p>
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

        {/* TECH STACK */}
        <section className="space-y-5">
          <div>
            <Badge variant="outline" className="text-xs mb-3">Chapter 7</Badge>
            <h2 className="text-3xl font-display font-bold">For the curious — under the hood</h2>
            <p className="text-muted-foreground mt-2">
              If you opened the engine bay, here's what you'd find. No magic, just thoughtful pieces wired together.
            </p>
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

        {/* ROADMAP */}
        <section className="space-y-5">
          <div>
            <Badge variant="outline" className="text-xs mb-3">Chapter 8</Badge>
            <h2 className="text-3xl font-display font-bold">Where we're going</h2>
            <p className="text-muted-foreground mt-2 leading-relaxed">
              We're shipping fast, but we're honest about what's still ahead. The next few milestones — in the order
              we're tackling them — are about deepening the loop, not widening it.
            </p>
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
          <h2 className="text-3xl sm:text-4xl font-display font-bold">
            Pick a trend. Ship an ad. <span className="bg-gradient-primary bg-clip-text text-transparent">That's the whole loop.</span>
          </h2>
          <p className="text-muted-foreground max-w-md mx-auto">
            No briefs. No blank pages. Just live culture, ranked for you, ready to remix.
          </p>
          <Button asChild size="lg" className="bg-gradient-primary text-primary-foreground border-0 animate-gradient">
            <Link to="/trends"><Sparkles className="w-4 h-4 mr-2" /> Start with trends</Link>
          </Button>
        </section>
      </div>
    </AppLayout>
  );
}
