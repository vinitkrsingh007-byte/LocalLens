import { MapPin, Camera, Sparkles, CheckCircle2 } from 'lucide-react';

const FLOATING_ICONS = [
  { Icon: MapPin, className: 'left-[8%] top-[22%] [animation-delay:0s]', size: 'h-7 w-7' },
  { Icon: Camera, className: 'right-[10%] top-[20%] [animation-delay:1.4s]', size: 'h-6 w-6' },
  { Icon: Sparkles, className: 'left-[14%] bottom-[22%] [animation-delay:2.6s]', size: 'h-6 w-6' },
  { Icon: CheckCircle2, className: 'right-[13%] bottom-[24%] [animation-delay:0.8s]', size: 'h-7 w-7' },
  { Icon: MapPin, className: 'left-[48%] top-[10%] [animation-delay:3.2s]', size: 'h-5 w-5' },
];

/**
 * Pure GPU-animated motion backdrop for the Website hero.
 * Plays smoothly behind the headline even without a hero-video.mp4 file.
 */
export default function HeroMotionBackdrop() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {/* Drifting ambient aurora orbs */}
      <div className="animate-ll-orb-a absolute -left-24 -top-24 h-96 w-96 rounded-full bg-[#C4E97A]/25 blur-[95px]" />
      <div className="animate-ll-orb-b absolute -bottom-28 -right-20 h-[28rem] w-[28rem] rounded-full bg-[#2E8568]/45 blur-[110px]" />
      <div className="animate-ll-orb-a absolute left-1/2 top-1/3 h-64 w-64 -translate-x-1/2 rounded-full bg-[#C4E97A]/12 blur-[90px] [animation-delay:-6s]" />

      {/* Gently gliding dot grid */}
      <div className="animate-ll-grid-pan absolute inset-0 opacity-40 [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_78%)]" />

      {/* Subtle pulsing hyperlocal radar rings */}
      <span className="animate-ll-radar absolute left-1/2 top-1/2 h-[340px] w-[340px] rounded-full border border-[#C4E97A]/25 sm:h-[460px] sm:w-[460px]" />
      <span className="animate-ll-radar-delay-1 absolute left-1/2 top-1/2 h-[340px] w-[340px] rounded-full border border-[#C4E97A]/20 sm:h-[460px] sm:w-[460px]" />
      <span className="animate-ll-radar-delay-2 absolute left-1/2 top-1/2 h-[340px] w-[340px] rounded-full border border-white/15 sm:h-[460px] sm:w-[460px]" />

      {/* Soft drifting discovery icons */}
      {FLOATING_ICONS.map(({ Icon, className, size }, idx) => (
        <span
          key={idx}
          className={`animate-ll-pin-float absolute hidden text-[#C4E97A] sm:block ${className}`}
        >
          <Icon className={size} strokeWidth={1.6} />
        </span>
      ))}

      {/* Readability vignette */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_30%,rgba(8,29,24,0.65)_100%)]" />
    </div>
  );
}
