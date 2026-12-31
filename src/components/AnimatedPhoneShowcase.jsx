import { useEffect, useState } from 'react';
import { Camera, Check, MapPin, Sparkles, X } from 'lucide-react';
import { SAMPLE_PRODUCTS } from '../data/mockData';
import { cn } from '../utils/formatters';

const SCENES = [
  { id: 'scan', label: 'Scan' },
  { id: 'map', label: 'Searches' },
  { id: 'reply', label: 'Profile' },
];

/**
 * Animated floating phone showcase for the Website #download section.
 * Cycles smoothly through Scan (AI laser), Map (pulsing pins), and YES/NO reply.
 */
export default function AnimatedPhoneShowcase() {
  const [activeScene, setActiveScene] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      setActiveScene((prev) => (prev + 1) % SCENES.length);
    }, 3000);
    return () => window.clearInterval(id);
  }, []);

  const product = SAMPLE_PRODUCTS[0];

  return (
    <div className="relative flex min-h-[440px] w-full max-w-[460px] items-center justify-center">
      {/* Ambient soft glow halo behind phone */}
      <div
        className="pointer-events-none absolute h-72 w-72 rounded-full bg-[#103A2E]/20 blur-3xl"
        aria-hidden="true"
      />

      {/* Floating micro-pill (left) — positioned cleanly outside the phone */}
      <div className="animate-ll-badge-bob absolute -left-2 top-16 z-20 hidden items-center gap-2 rounded-2xl border border-[#103A2E]/10 bg-white px-3.5 py-2.5 shadow-xl xl:-left-10 xl:flex">
        <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-violet-500/15 text-violet-600">
          <Sparkles className="h-4 w-4" />
        </span>
        <div className="text-left leading-tight">
          <p className="text-[11px] font-extrabold text-[#103A2E]">AI Scan Ready</p>
          <p className="text-[10px] text-[#5C6660]">Auto-detects items</p>
        </div>
      </div>

      {/* Floating micro-pill (right) — positioned cleanly outside the phone */}
      <div className="animate-ll-badge-bob-delay absolute -right-2 bottom-20 z-20 hidden items-center gap-2 rounded-2xl border border-[#103A2E]/10 bg-[#103A2E] px-3.5 py-2.5 text-white shadow-xl xl:-right-10 xl:flex">
        <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-300">
          <Check className="h-4 w-4" strokeWidth={3} />
        </span>
        <div className="text-left leading-tight">
          <p className="text-[11px] font-extrabold text-white">Confirmed · YES</p>
          <p className="text-[10px] text-white/65">Live shop reply</p>
        </div>
      </div>

      {/* Floating Phone Frame */}
      <div className="animate-ll-phone-float relative z-10 w-[268px] rounded-[2.8rem] border-[9px] border-[#103A2E] bg-[#0B0B10] p-3.5 text-white shadow-[0_32px_70px_-15px_rgba(16,58,46,0.55)]">
        {/* Speaker notch */}
        <div className="mx-auto mb-3 h-1.5 w-16 rounded-full bg-white/15" />

        {/* Screen Stage */}
        <div className="relative h-[340px] overflow-hidden rounded-[1.75rem] border border-white/[0.08] bg-[#12121B]">
          {/* SCENE 0: AI Camera Scan Laser */}
          <div
            className={cn(
              'absolute inset-0 flex flex-col p-3.5 transition-all duration-500',
              activeScene === 0
                ? 'translate-y-0 opacity-100'
                : 'pointer-events-none translate-y-3 opacity-0'
            )}
          >
            <div className="flex items-center justify-between text-[10px] font-semibold text-violet-300">
              <span className="inline-flex items-center gap-1">
                <Sparkles className="h-3 w-3" />
                AI Camera
              </span>
              <span className="rounded-full bg-violet-500/20 px-2 py-0.5 text-[9px]">Scanning</span>
            </div>

            <div className="relative mt-3 flex flex-1 items-center justify-center overflow-hidden rounded-2xl border border-violet-400/25 bg-[#0B0B10]">
              <div className="flex h-28 w-28 items-center justify-center overflow-hidden rounded-2xl bg-[#F4F5F7] p-2.5 shadow-lg">
                <img
                  src={product.image}
                  alt={product.name}
                  className="h-full w-full object-contain"
                />
              </div>
              {/* Corner brackets */}
              <span className="absolute left-3 top-3 h-5 w-5 rounded-tl-lg border-l-2 border-t-2 border-violet-400" />
              <span className="absolute right-3 top-3 h-5 w-5 rounded-tr-lg border-r-2 border-t-2 border-violet-400" />
              <span className="absolute bottom-3 left-3 h-5 w-5 rounded-bl-lg border-b-2 border-l-2 border-violet-400" />
              <span className="absolute bottom-3 right-3 h-5 w-5 rounded-br-lg border-b-2 border-r-2 border-violet-400" />
              {/* Sweeping Laser Line */}
              <div className="animate-ll-scan-laser absolute inset-x-4 h-0.5 rounded-full bg-violet-400 shadow-[0_0_16px_5px_rgba(139,92,246,0.8)]" />
            </div>

            <div className="mt-3 flex justify-center">
              <span className="animate-ll-violet-pulse flex h-12 w-12 items-center justify-center rounded-full bg-violet-500 text-white shadow-[0_0_20px_rgba(139,92,246,0.55)]">
                <Camera className="h-5 w-5" />
              </span>
            </div>
          </div>

          {/* SCENE 1: Dark Map + Pulsing Pins + Bottom Sheet */}
          <div
            className={cn(
              'absolute inset-0 flex flex-col transition-all duration-500',
              activeScene === 1
                ? 'translate-y-0 opacity-100'
                : 'pointer-events-none translate-y-3 opacity-0'
            )}
          >
            {/* Dark Stylized Map Grid */}
            <div className="relative flex-1 overflow-hidden bg-[#0E0F18]">
              <div className="bg-dot-subtle absolute inset-0 opacity-30 invert" />
              {/* Subtle glowing pins */}
              <div className="absolute left-[26%] top-[34%]">
                <span className="animate-ll-pin-ripple absolute -inset-1 rounded-full bg-violet-500" />
                <span className="relative flex h-6 w-6 items-center justify-center rounded-full bg-violet-500 text-white shadow-lg">
                  <MapPin className="h-3.5 w-3.5" />
                </span>
              </div>
              <div className="absolute right-[24%] top-[24%]">
                <span className="animate-ll-pin-ripple absolute -inset-1 rounded-full bg-violet-400 [animation-delay:0.6s]" />
                <span className="relative flex h-5 w-5 items-center justify-center rounded-full bg-violet-400 text-[#0B0B10]">
                  <MapPin className="h-3 w-3" />
                </span>
              </div>
              <div className="absolute bottom-[28%] left-[54%]">
                <span className="animate-ll-pin-ripple absolute -inset-1 rounded-full bg-emerald-400 [animation-delay:1.1s]" />
                <span className="relative flex h-5 w-5 items-center justify-center rounded-full bg-emerald-400 text-[#0B0B10]">
                  <MapPin className="h-3 w-3" />
                </span>
              </div>
            </div>

            {/* Bottom Sheet */}
            <div className="rounded-t-2xl border-t border-white/10 bg-[#181824] p-3">
              <span className="mx-auto mb-2 block h-1 w-8 rounded-full bg-white/20" />
              <p className="text-[11px] font-bold text-white">Nearby local shops</p>
              <div className="mt-2 space-y-1.5">
                <div className="flex items-center justify-between rounded-xl bg-[#0B0B10] px-2.5 py-2 text-[10px]">
                  <span className="font-semibold text-slate-200">Local Electronics</span>
                  <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 font-bold text-emerald-300">
                    Confirmed
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-xl bg-[#0B0B10] px-2.5 py-2 text-[10px]">
                  <span className="font-semibold text-slate-200">City Wholesale Hub</span>
                  <span className="rounded-full bg-amber-500/20 px-2 py-0.5 font-bold text-amber-300">
                    Awaiting
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* SCENE 2: Seller Big YES / NO Reply */}
          <div
            className={cn(
              'absolute inset-0 flex flex-col justify-between p-3.5 transition-all duration-500',
              activeScene === 2
                ? 'translate-y-0 opacity-100'
                : 'pointer-events-none translate-y-3 opacity-0'
            )}
          >
            <div>
              <div className="flex items-center justify-between text-[10px] font-semibold text-emerald-300">
                <span>Seller Reply</span>
                <span className="rounded-full bg-emerald-500/20 px-2 py-0.5">Live</span>
              </div>
              <div className="mt-3 overflow-hidden rounded-2xl border border-white/10 bg-[#0B0B10] p-4 text-center">
                <div className="mx-auto flex h-24 w-24 items-center justify-center overflow-hidden rounded-2xl bg-[#F4F5F7] p-2">
                  <img
                    src={product.image}
                    alt={product.name}
                    className="h-full w-full object-contain"
                  />
                </div>
                <p className="mt-2 text-xs font-bold text-white">In stock at your shop?</p>
                <p className="text-[10px] text-slate-400">One tap confirms availability</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="flex h-14 items-center justify-center gap-1.5 rounded-2xl bg-emerald-500 text-sm font-extrabold text-slate-950 shadow-[0_6px_18px_rgba(16,185,129,0.4)]">
                <Check className="h-4 w-4" strokeWidth={3} />
                YES
              </div>
              <div className="flex h-14 items-center justify-center gap-1.5 rounded-2xl bg-rose-500/85 text-sm font-extrabold text-white">
                <X className="h-4 w-4" strokeWidth={3} />
                NO
              </div>
            </div>
          </div>
        </div>

        {/* Clickable Bottom 3-Tab Bar */}
        <div className="mt-3 grid grid-cols-3 gap-1 rounded-2xl bg-[#15151E] p-1.5 text-center text-[9px] font-bold">
          {SCENES.map((scene, idx) => (
            <button
              key={scene.id}
              type="button"
              onClick={() => setActiveScene(idx)}
              className={cn(
                'rounded-xl py-1.5 transition-all',
                activeScene === idx
                  ? 'bg-violet-500/25 text-violet-200 ring-1 ring-inset ring-violet-400/35'
                  : 'text-slate-500 hover:text-slate-300'
              )}
            >
              {scene.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
