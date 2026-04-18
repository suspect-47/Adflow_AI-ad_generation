import { useState } from "react";
import { Trend } from "@/services/trends";
import { Play } from "lucide-react";

interface Props {
  trend: Trend;
}

/** Card media: thumbnail by default, swaps to the platform embed iframe on click. */
export const TrendCardMedia = ({ trend }: Props) => {
  const [playing, setPlaying] = useState(false);

  if (playing && trend.embedUrl) {
    return (
      <iframe
        src={trend.embedUrl}
        className="absolute inset-0 w-full h-full"
        allow="autoplay; encrypted-media; picture-in-picture"
        allowFullScreen
        title={trend.title}
      />
    );
  }

  return (
    <button
      type="button"
      onClick={(e) => {
        if (!trend.embedUrl) return;
        e.stopPropagation();
        setPlaying(true);
      }}
      className="absolute inset-0 w-full h-full group/media"
      aria-label={`Play ${trend.title}`}
    >
      <img
        src={trend.thumbnail}
        alt={trend.title}
        className="w-full h-full object-cover transition-transform group-hover/media:scale-105"
        loading="lazy"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-foreground/80 via-foreground/20 to-transparent" />
      {trend.embedUrl && (
        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover/media:opacity-100 transition-opacity">
          <div className="w-14 h-14 rounded-full bg-background/30 backdrop-blur-md flex items-center justify-center">
            <Play className="w-7 h-7 text-primary-foreground fill-primary-foreground ml-0.5" />
          </div>
        </div>
      )}
    </button>
  );
};
