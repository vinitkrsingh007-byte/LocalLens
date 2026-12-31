import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Download,
  Smartphone,
  Store,
  CheckCircle2,
  ArrowRight,
  MapPin,
  Clock,
  ShieldCheck,
  Sparkles,
  Camera,
  CheckCheck,
  Headphones,
  Footprints,
  Coffee,
  Wrench,
  Dumbbell,
  Lamp,
  BookOpen,
  Building2,
} from 'lucide-react';
import PublicLayout from '../../layouts/PublicLayout';
import AnimatedPhoneShowcase from '../../components/AnimatedPhoneShowcase';
import HeroMotionBackdrop from '../../components/HeroMotionBackdrop';
import ScrollReveal from '../../components/ScrollReveal';

const CATEGORIES = [
  { label: 'Electronics', icon: Headphones },
  { label: 'Footwear', icon: Footprints },
  { label: 'Home & Kitchen', icon: Coffee },
  { label: 'Hardware & Tools', icon: Wrench },
  { label: 'Sports & Fitness', icon: Dumbbell },
  { label: 'Study & Lighting', icon: Lamp },
  { label: 'Books & Stationery', icon: BookOpen },
  { label: 'Mobile Gear', icon: Smartphone },
];

const BENEFITS = [
  {
    icon: Clock,
    title: 'Save hours of travel',
    desc: 'Know which local store actually has your item in stock before stepping out.',
  },
  {
    icon: CheckCircle2,
    title: 'Verified YES / NO replies',
    desc: 'Real answers directly from neighborhood shopkeepers and wholesalers.',
  },
  {
    icon: Building2,
    title: 'Retail & wholesale together',
    desc: 'Whether you need one piece or bulk stock, compare nearby local options.',
  },
  {
    icon: ShieldCheck,
    title: 'Privacy built in',
    desc: 'Your phone and email stay hidden until a business confirms availability.',
  },
];

const STEPS = [
  {
    num: '01',
    title: 'Download the app',
    desc: 'Install LocalLens on your Android phone directly from this page in seconds.',
  },
  {
    num: '02',
    title: 'Snap a product photo',
    desc: 'Inside the app, point your camera at anything you want to find locally.',
  },
  {
    num: '03',
    title: 'Shops confirm stock',
    desc: 'Nearby retailers and wholesalers receive your request and reply YES or NO.',
  },
  {
    num: '04',
    title: 'Head to the right store',
    desc: 'Compare responses on the map and visit the confirmed shop with confidence.',
  },
];

export default function LandingPage() {
  const location = useLocation();
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [installedMsg, setInstalledMsg] = useState('');
  const [videoAvailable, setVideoAvailable] = useState(true);

  useEffect(() => {
    if (location.hash) {
      const id = location.hash.replace('#', '');
      const el = document.getElementById(id);
      if (el) setTimeout(() => el.scrollIntoView({ behavior: 'smooth' }), 60);
    }
  }, [location.hash]);

  // Listen for real Android/Chrome PWA install prompt
  useEffect(() => {
    const onBeforeInstall = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    const onInstalled = () => {
      setDeferredPrompt(null);
      setInstalledMsg('LocalLens is now installed on your device!');
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setInstalledMsg('Installing LocalLens to your home screen...');
      }
      setDeferredPrompt(null);
    } else {
      setInstalledMsg(
        'On Android Chrome: tap Menu (⋮) → Install app / Add to Home screen.'
      );
    }
  };

  return (
    <PublicLayout>
      <div className="theme-web bg-[#FAF6EE] text-[#1E2623]">
        {/* 1. FULL-WIDTH CINEMATIC HERO WITH VIDEO SLOT (Pure Info + Download) */}
        <section className="mx-auto max-w-7xl px-4 pb-10 pt-5 sm:px-6 sm:pt-8 lg:px-8">
          <div className="relative flex min-h-[540px] items-center justify-center overflow-hidden rounded-[2.5rem] bg-[#0E3128] px-6 py-20 text-center text-white shadow-elevated sm:min-h-[620px] sm:px-12">
            {/* Optional drop-in real background video: place public/hero-video.mp4 */}
            {videoAvailable && (
              <video
                autoPlay
                loop
                muted
                playsInline
                onError={() => setVideoAvailable(false)}
                className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-45"
                aria-hidden="true"
              >
                <source src="/hero-video.mp4" type="video/mp4" />
              </video>
            )}

            {/* Living cinema-grade motion backdrop (or layered under hero-video.mp4) */}
            <HeroMotionBackdrop />

            <div className="relative z-10 mx-auto max-w-4xl">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-[#C4E97A] backdrop-blur-sm">
                <span className="h-2 w-2 rounded-full bg-[#C4E97A]" />
                Find Local Stock. Faster.
              </span>

              <h1 className="mt-7 font-display text-4xl font-extrabold leading-[1.03] tracking-[-0.04em] sm:text-6xl lg:text-[72px]">
                Every city holds
                <br />
                what you’re <span className="text-[#C4E97A]">looking for.</span>
              </h1>

              <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-white/85 sm:text-xl">
                LocalLens connects everyday shoppers with nearby local shops and wholesalers.
                All discovery happens inside our simple, camera-first mobile app.
              </p>

              <div className="mt-10 flex flex-col items-center justify-center gap-3.5 sm:flex-row">
                <a
                  href="#download"
                  className="inline-flex w-full items-center justify-center gap-2.5 rounded-full bg-[#C4E97A] px-8 py-4 text-sm font-extrabold text-[#103A2E] shadow-lg transition-transform duration-150 hover:-translate-y-0.5 hover:bg-[#b6e062] sm:w-auto"
                >
                  <Download className="h-4 w-4" />
                  Download the App
                </a>
                <a
                  href="#for-businesses"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-white/30 bg-white/10 px-8 py-4 text-sm font-bold text-white backdrop-blur-sm transition-colors hover:bg-white/20 sm:w-auto"
                >
                  <Store className="h-4 w-4" />
                  Register Your Shop
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* 2. EDITORIAL MISSION STATEMENT */}
        <section id="about" className="mx-auto max-w-5xl px-4 py-16 text-center sm:px-6 sm:py-24 lg:px-8">
          <ScrollReveal>
            <span className="text-xs font-bold uppercase tracking-widest text-[#103A2E]/65">
              About LocalLens
            </span>
            <h2 className="mt-4 font-display text-3xl font-extrabold leading-tight tracking-tight text-[#103A2E] sm:text-5xl">
              Local shops carry great products — they just aren’t visible online.
            </h2>
            <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-[#5C6660] sm:text-lg">
              We built LocalLens to bridge the gap between people looking for something right now
              and the trusted retailers and wholesalers just a few streets away. No endless delivery
              waits, no fake listings, and no shopping cart clutter.
            </p>
          </ScrollReveal>
        </section>

        {/* 3. FOUR CORE BENEFITS */}
        <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {BENEFITS.map((b, idx) => {
              const Icon = b.icon;
              return (
                <ScrollReveal key={b.title} delayMs={idx * 90}>
                  <div className="h-full rounded-[1.75rem] border border-[#103A2E]/10 bg-white p-8 shadow-card transition-all duration-200 hover:-translate-y-1 hover:shadow-soft">
                    <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EBF2EC] text-[#103A2E]">
                      <Icon className="h-6 w-6" />
                    </span>
                    <h3 className="mt-6 font-display text-lg font-extrabold text-[#103A2E]">
                      {b.title}
                    </h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-[#5C6660]">{b.desc}</p>
                  </div>
                </ScrollReveal>
              );
            })}
          </div>
        </section>

        {/* 4. SCROLLING CATEGORIES STRIP (pure informational marquee) */}
        <section className="overflow-hidden border-y border-[#103A2E]/10 bg-[#EBF2EC] py-12">
          <p className="mb-6 text-center text-xs font-bold uppercase tracking-widest text-[#103A2E]/70">
            Made for everyday local categories
          </p>
          <div className="overflow-hidden">
            <div className="animate-ll-marquee gap-4 px-4">
              {[...CATEGORIES, ...CATEGORIES].map((cat, idx) => {
                const Icon = cat.icon;
                return (
                  <span
                    key={`${cat.label}-${idx}`}
                    className="inline-flex shrink-0 items-center gap-3 rounded-full border border-[#103A2E]/10 bg-white px-6 py-3.5 text-sm font-bold text-[#103A2E] shadow-sm"
                  >
                    <Icon className="h-4 w-4 text-[#103A2E]" />
                    {cat.label}
                  </span>
                );
              })}
            </div>
          </div>
        </section>

        {/* 5. 4-STEP "HOW IT WORKS" */}
        <section id="how-it-works" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-24 lg:px-8">
          <ScrollReveal>
          <div className="relative overflow-hidden rounded-[2.5rem] bg-[#103A2E] p-8 text-white sm:p-14">
            <div className="animate-ll-orb-b pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#C4E97A]/15 blur-3xl" aria-hidden="true" />
            <div className="mx-auto max-w-2xl text-center">
              <span className="text-xs font-bold uppercase tracking-widest text-[#C4E97A]">
                How It Works
              </span>
              <h2 className="mt-3 font-display text-3xl font-extrabold sm:text-5xl">
                Simple from the first download.
              </h2>
            </div>

            <div className="relative z-10 mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {STEPS.map((s) => (
                <div
                  key={s.num}
                  className="rounded-3xl border border-white/15 bg-white/[0.06] p-7 transition-all duration-200 hover:-translate-y-1 hover:bg-white/[0.11]"
                >
                  <span className="font-display text-4xl font-extrabold text-[#C4E97A]">
                    {s.num}
                  </span>
                  <h3 className="mt-5 font-display text-lg font-bold">{s.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-white/75">{s.desc}</p>
                </div>
              ))}
            </div>
          </div>
          </ScrollReveal>
        </section>

        {/* 6. DEDICATED DOWNLOAD THE APP SECTION */}
        <section id="download" className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
          <ScrollReveal>
          <div className="relative grid grid-cols-1 items-center gap-10 overflow-hidden rounded-[2.5rem] bg-[#C4E97A] p-8 text-[#103A2E] sm:p-14 lg:grid-cols-12">
            {/* Soft drifting background glow orbs inside download card */}
            <div className="animate-ll-orb-a pointer-events-none absolute -left-16 -top-16 h-64 w-64 rounded-full bg-white/35 blur-3xl" aria-hidden="true" />
            <div className="animate-ll-orb-b pointer-events-none absolute -bottom-20 right-10 h-72 w-72 rounded-full bg-[#103A2E]/15 blur-3xl" aria-hidden="true" />
            <div className="relative z-10 lg:col-span-7">
              <span className="inline-flex items-center gap-2 rounded-full bg-[#103A2E]/10 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-[#103A2E]">
                <Smartphone className="h-3.5 w-3.5" />
                LocalLens Mobile App
              </span>
              <h2 className="mt-5 font-display text-3xl font-extrabold leading-tight sm:text-5xl">
                Get LocalLens on your phone.
              </h2>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-[#103A2E]/80">
                Everything — camera photo recognition, dark nearby map, real-time stock status,
                and instant seller replies — lives cleanly inside the LocalLens mobile app.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleInstallClick}
                  className="inline-flex items-center gap-2.5 rounded-full bg-[#103A2E] px-8 py-4 text-sm font-extrabold text-white shadow-md transition-transform hover:-translate-y-0.5 hover:bg-[#0B2A21]"
                >
                  <Download className="h-4 w-4 text-[#C4E97A]" />
                  Install on Android
                </button>
                <Link
                  to="/customer/scan"
                  className="inline-flex items-center gap-2 rounded-full border border-[#103A2E]/25 bg-white/70 px-7 py-4 text-sm font-bold text-[#103A2E] transition-colors hover:bg-white"
                >
                  Open Web App
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>

              {installedMsg && (
                <p className="mt-4 inline-flex items-center gap-2 rounded-2xl bg-[#103A2E]/10 px-4 py-2.5 text-xs font-semibold text-[#103A2E]">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  {installedMsg}
                </p>
              )}

              <p className="mt-5 text-xs font-medium text-[#103A2E]/70">
                Android Chrome: Menu (⋮) → <strong>Install app</strong> · iPhone Safari: Share →{' '}
                <strong>Add to Home Screen</strong>
              </p>
            </div>

            {/* Living Animated Dark-App Phone Showcase */}
            <div className="relative z-10 flex justify-center lg:col-span-5">
              <AnimatedPhoneShowcase />
            </div>
          </div>
          </ScrollReveal>
        </section>

        {/* 7. FOR BUSINESSES / REGISTER YOUR SHOP */}
        <section id="for-businesses" className="mx-auto max-w-7xl px-4 pb-24 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-8 rounded-[2.5rem] border border-[#103A2E]/10 bg-white p-8 shadow-soft sm:p-14 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <span className="inline-flex items-center gap-2 rounded-full bg-[#EBF2EC] px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-[#103A2E]">
                <Store className="h-3.5 w-3.5" />
                For Local Businesses
              </span>
              <h2 className="mt-4 font-display text-3xl font-extrabold text-[#103A2E] sm:text-4xl">
                Own a local shop or wholesale business?
              </h2>
              <p className="mt-3 max-w-2xl text-base leading-relaxed text-[#5C6660]">
                Put your storefront on LocalLens in minutes. When nearby shoppers need something
                you sell, simply tap <strong>YES</strong> or <strong>NO</strong> in the app — no
                complicated catalog software required.
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row lg:col-span-4 lg:flex-col lg:items-end">
              <Link
                to="/signup?role=seller"
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#103A2E] px-8 py-4 text-sm font-bold text-white transition-transform hover:-translate-y-0.5 hover:bg-[#0B2A21] sm:w-auto"
              >
                Register Your Shop
                <ArrowRight className="h-4 w-4 text-[#C4E97A]" />
              </Link>
              <Link
                to="/login"
                className="inline-flex w-full items-center justify-center rounded-full border border-[#103A2E]/20 px-7 py-3.5 text-sm font-semibold text-[#103A2E] hover:bg-[#FAF6EE] sm:w-auto"
              >
                Partner Sign In
              </Link>
            </div>
          </div>
        </section>
      </div>
    </PublicLayout>
  );
}
