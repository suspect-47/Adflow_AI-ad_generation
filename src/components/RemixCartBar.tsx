// Floating bottom bar that appears whenever the user has selected ≥1 item to remix.
import { useNavigate } from "react-router-dom";
import { useRemixCart } from "@/contexts/RemixCartContext";
import { Button } from "@/components/ui/button";
import { Wand2, X, Sparkles } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

export const RemixCartBar = () => {
  const { items, count, clear, remove } = useRemixCart();
  const navigate = useNavigate();
  const { user } = useAuth();

  if (count === 0) return null;

  const handleRemix = () => {
    sessionStorage.setItem("adflow_remix_batch", JSON.stringify(items));
    clear();
    if (user) navigate("/ads");
    else navigate("/auth");
  };

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 w-[min(92vw,720px)] animate-fade-in">
      <div className="rounded-2xl border border-border bg-card/95 backdrop-blur-xl shadow-elegant px-3 py-2.5 flex items-center gap-3">
        <div className="flex -space-x-2 shrink-0">
          {items.slice(0, 4).map((it) => (
            <div
              key={it.id}
              className="relative w-9 h-9 rounded-lg border-2 border-card overflow-hidden bg-muted group"
              title={it.title}
            >
              {it.thumbnail ? (
                <img src={it.thumbnail} alt="" className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full bg-gradient-primary flex items-center justify-center">
                  <Sparkles className="w-3.5 h-3.5 text-primary-foreground" />
                </div>
              )}
              <button
                onClick={() => remove(it.id)}
                className="absolute inset-0 bg-foreground/60 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity"
                aria-label="Remove from cart"
              >
                <X className="w-3.5 h-3.5 text-primary-foreground" />
              </button>
            </div>
          ))}
          {count > 4 && (
            <div className="w-9 h-9 rounded-lg border-2 border-card bg-muted flex items-center justify-center text-xs font-semibold">
              +{count - 4}
            </div>
          )}
        </div>

        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold leading-tight">
            {count} {count === 1 ? "item" : "items"} ready to fuse
          </p>
          <p className="text-xs text-muted-foreground truncate">
            {items.map((i) => i.title).join(" · ")}
          </p>
        </div>

        <Button variant="ghost" size="sm" onClick={clear} className="shrink-0">
          Clear
        </Button>
        <Button
          onClick={handleRemix}
          className="bg-gradient-primary text-primary-foreground border-0 shadow-glow shrink-0"
        >
          <Wand2 className="w-4 h-4" /> Remix {count}
        </Button>
      </div>
    </div>
  );
};
