// Confetti + sound burst on publish — call celebratePublish() to fire.
import confetti from "canvas-confetti";

// Tiny success "pop" — base64 wav, ~3KB. Falls back silently if blocked.
const POP_SOUND =
  "data:audio/wav;base64,UklGRiQEAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAEAAB/AID/gP+A/4D/gf+B/4H/gv+C/4P/g/+E/4X/hv+H/4j/if+K/4v/jP+N/4//kP+R/5P/lP+W/5f/mf+a/5z/nv+f/6H/o/+l/6f/qf+r/63/r/+x/7P/tf+3/7n/u/+9/7//wf/D/8X/x//J/8v/zf/P/9H/0//V/9f/2f/b/93/3//h/+P/5f/n/+n/6//s/+7/8P/y//T/9f/3//n/+v/8//3//v8AAAEAAwAEAAYABwAJAAoADAANAA8AEAARABMAFAAVABcAGAAZABoAGwAcAB0AHgAfACAAIQAhACIAIwAjACQAJAAlACUAJgAmACYAJgAnACcAJwAnACcAJwAnACcAJgAmACYAJgAlACUAJAAkACMAIwAiACEAIQAgAB8AHgAdABwAGwAaABkAGAAXABYAFAATABIAEAAPAA0ADAAKAAkABwAGAAQAAwABAAAA/v/8//v/+f/4//b/9P/z//H/8P/u/+3/6//q/+j/5//l/+T/4//h/+D/3//e/93/3P/b/9r/2f/Y/9f/1//W/9X/1f/U/9T/0//T/9P/0v/S/9L/0v/S/9L/0v/T/9P/0//U/9T/1f/V/9b/1//X/9j/2f/a/9v/3P/d/97/3//g/+H/4v/k/+X/5v/o/+n/6v/s/+3/7//w//L/8//1//b/+P/5//v//P/+/wAAAQADAAQABgAHAAkACgAMAA0ADwAQABEAEgAUABUAFgAXABgAGQAaABoAGwAcABwAHQAdAB4AHgAeAB4AHgAeAB4AHgAdAB0AHQAcABwAGwAaABoAGQAYABcAFgAVABQAEgARABAADwANAAwACgAJAAcABQAEAAIAAQD//w==";

let audioCtx: AudioContext | null = null;
let bufferCache: AudioBuffer | null = null;

const playPop = async () => {
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
    if (audioCtx.state === "suspended") await audioCtx.resume();
    if (!bufferCache) {
      const res = await fetch(POP_SOUND);
      const arr = await res.arrayBuffer();
      bufferCache = await audioCtx.decodeAudioData(arr);
    }
    const src = audioCtx.createBufferSource();
    src.buffer = bufferCache;
    const gain = audioCtx.createGain();
    gain.gain.value = 0.4;
    src.connect(gain).connect(audioCtx.destination);
    src.start(0);
  } catch {
    // silent fail — autoplay restrictions etc.
  }
};

export const celebratePublish = () => {
  // Quick triple confetti burst
  const end = Date.now() + 600;
  const colors = ["#a855f7", "#7c3aed", "#ec4899", "#fbbf24", "#22d3ee"];

  (function frame() {
    confetti({
      particleCount: 4,
      angle: 60,
      spread: 70,
      origin: { x: 0, y: 0.8 },
      colors,
      disableForReducedMotion: true,
    });
    confetti({
      particleCount: 4,
      angle: 120,
      spread: 70,
      origin: { x: 1, y: 0.8 },
      colors,
      disableForReducedMotion: true,
    });
    if (Date.now() < end) requestAnimationFrame(frame);
  })();

  // Center burst
  confetti({
    particleCount: 80,
    spread: 100,
    origin: { y: 0.6 },
    colors,
    disableForReducedMotion: true,
  });

  playPop();
};
