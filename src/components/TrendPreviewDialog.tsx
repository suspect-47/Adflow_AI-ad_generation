// In-place trend preview — watch the video & see metadata without leaving Trends.
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Trend } from "@/services/trends";
import { Wand2, ExternalLink, Play, Heart, MessageCircle, Eye } from "lucide-react";
import { VisuallyHidden } from "@radix-ui/react-visually-hidden";

interface Props {
  trend: (Trend & { videoUrl?: string | null; description?: string | null }) | null;
  onOpenChange: (open: boolean) => void;
  onUseInAd: (trend: Trend) => void;
}

export const TrendPreviewDialog = ({ trend, onOpenChange, onUseInAd }: Props) => {
  if (!trend) return null;

  const externalUrl =
    trend.platform === "TikTok"
      ? `https://www.tiktok.com/@${trend.creator?.replace(/^@/, "")}`
      : `https://www.youtube.com/results?search_query=${encodeURIComponent(trend.title)}`;

  return (
    <Dialog open={!!trend} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl p-0 overflow-hidden border-border/50 bg-card">
        <VisuallyHidden>
          <DialogTitle>{trend.title}</DialogTitle>
          <DialogDescription>Preview of trending content from {trend.creator}</DialogDescription>
        </VisuallyHidden>

        <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_320px]">
          {/* Media */}
          <div className="relative aspect-[9/16] md:aspect-auto md:h-[600px] bg-foreground overflow-hidden">
            {trend.videoUrl ? (
              <video
                src={trend.videoUrl}
                poster={trend.thumbnail}
                className="w-full h-full object-cover"
                controls
                autoPlay
                loop
                playsInline
              />
            ) : (
              <>
                <img src={trend.thumbnail} alt={trend.title} className="w-full h-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-foreground/80 to-transparent" />
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-20 h-20 rounded-full bg-background/20 backdrop-blur-md flex items-center justify-center">
                    <Play className="w-10 h-10 text-primary-foreground fill-primary-foreground ml-1" />
                  </div>
                </div>
                <div className="absolute bottom-4 left-4 right-4 text-primary-foreground text-xs">
                  No video preview available — open on {trend.platform} to watch.
                </div>
              </>
            )}
          </div>

          {/* Side panel */}
          <div className="p-6 flex flex-col gap-4 max-h-[600px] overflow-y-auto">
            <Badge className="self-start bg-gradient-primary border-0 text-primary-foreground">
              <Play className="w-3 h-3 mr-1" /> {trend.platform}
            </Badge>

            <div>
              <h2 className="font-display font-bold text-xl leading-tight">{trend.title}</h2>
              <p className="text-sm text-muted-foreground mt-1">{trend.creator}</p>
            </div>

            {trend.description && (
              <p className="text-sm text-foreground/80 leading-relaxed">{trend.description}</p>
            )}

            <div className="grid grid-cols-3 gap-2 py-3 border-y border-border/50">
              <Stat icon={<Eye className="w-3.5 h-3.5" />} label="Views" value={trend.views} />
              <Stat icon={<Heart className="w-3.5 h-3.5" />} label="Eng." value={trend.engagement} />
              <Stat icon={<MessageCircle className="w-3.5 h-3.5" />} label="Tags" value={String(trend.hashtags.length)} />
            </div>

            {trend.hashtags.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {trend.hashtags.map((h) => (
                  <span key={h} className="text-xs text-primary bg-accent px-2 py-1 rounded-full">{h}</span>
                ))}
              </div>
            )}

            <div className="mt-auto space-y-2 pt-2">
              <Button
                onClick={() => onUseInAd(trend)}
                className="w-full bg-gradient-primary text-primary-foreground border-0 shadow-glow"
              >
                <Wand2 className="w-4 h-4 mr-1.5" /> Remix into an ad
              </Button>
              <Button asChild variant="outline" className="w-full">
                <a href={externalUrl} target="_blank" rel="noopener noreferrer">
                  <ExternalLink className="w-4 h-4 mr-1.5" /> Open on {trend.platform}
                </a>
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

const Stat = ({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) => (
  <div className="flex flex-col items-center gap-0.5">
    <div className="flex items-center gap-1 text-muted-foreground text-[10px] uppercase tracking-wide">
      {icon} {label}
    </div>
    <div className="font-display font-semibold text-sm">{value}</div>
  </div>
);
