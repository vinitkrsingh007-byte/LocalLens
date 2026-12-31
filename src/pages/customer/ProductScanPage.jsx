import { useState, useRef, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Camera,
  ImagePlus,
  Sparkles,
  ArrowRight,
  X,
  Aperture,
  RotateCcw,
  Pencil,
  AlertCircle,
  WifiOff,
} from 'lucide-react';
import AppShell from '../../layouts/AppShell';
import { SAMPLE_PRODUCTS } from '../../data/mockData';
import { productService } from '../../services/discoveryService';
import { useLocalLens } from '../../hooks/useLocalLensState';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';
import { useToast } from '../../hooks/useToast';
import { validateImageFile } from '../../utils/validators';
import { cn } from '../../utils/formatters';

export default function ProductScanPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const isOnline = useOnlineStatus();
  const { setSelectedProduct, addRecentSearch } = useLocalLens();

  const fileInputRef = useRef(null);
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);

  const [previewUrl, setPreviewUrl] = useState(location.state?.previewUrl || '');
  const [imageFile, setImageFile] = useState(null);
  const [fileName, setFileName] = useState(location.state?.fileName || '');
  const [isSampleSelection, setIsSampleSelection] = useState(false);
  const [scanState, setScanState] = useState('idle'); // 'idle' | 'loading' | 'matched'
  const [scanError, setScanError] = useState('');
  const [matchedProduct, setMatchedProduct] = useState(null);
  const [editedName, setEditedName] = useState('');
  const [editedCategory, setEditedCategory] = useState('');

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    return () => stopCamera();
  }, []);

  const startCamera = async () => {
    setCameraError('');
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError('Camera unavailable in this browser. Tap Upload to pick a photo.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);
      window.setTimeout(() => {
        if (videoRef.current) videoRef.current.srcObject = stream;
      }, 50);
    } catch {
      setCameraError('Camera permission denied. Upload a photo or try a sample item below.');
    }
  };

  const captureFrame = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 640;
    canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
    setPreviewUrl(dataUrl);
    setFileName(`scan-${Date.now()}.jpg`);
    canvas.toBlob(
      (blob) => {
        if (blob) {
          setImageFile(new File([blob], `scan-${Date.now()}.jpg`, { type: 'image/jpeg' }));
        }
      },
      'image/jpeg',
      0.88
    );
    setIsSampleSelection(false);
    setScanError('');
    setScanState('idle');
    setMatchedProduct(null);
    stopCamera();
  };

  const handleGalleryFile = (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const err = validateImageFile(file);
    if (err) {
      setScanError(err);
      return;
    }
    const url = URL.createObjectURL(file);
    stopCamera();
    setPreviewUrl(url);
    setImageFile(file);
    setFileName(file.name);
    setIsSampleSelection(false);
    setScanError('');
    setScanState('idle');
    setMatchedProduct(null);
  };

  const handleSamplePick = (product) => {
    stopCamera();
    setPreviewUrl(product.image);
    setImageFile(null);
    setFileName(`${product.name} (sample)`);
    setIsSampleSelection(true);
    setScanError('');
    setScanState('matched');
    setMatchedProduct({ ...product, source: 'sample' });
    setEditedName(product.name || '');
    setEditedCategory(product.category || '');
    setSelectedProduct(product);
  };

  const handleIdentify = async () => {
    if (!previewUrl) {
      await startCamera();
      return;
    }

    setScanError('');
    if (isSampleSelection) {
      const found = SAMPLE_PRODUCTS.find((p) => fileName.includes(p.name)) || SAMPLE_PRODUCTS[0];
      setMatchedProduct({ ...found, source: 'sample' });
      setEditedName(found.name);
      setEditedCategory(found.category);
      setScanState('matched');
      return;
    }

    if (!isOnline) {
      setScanError("You're offline — connect to the internet to run AI product scan.");
      showToast({
        title: "You're offline",
        description: 'Connect to the internet to scan with AI.',
        tone: 'info',
      });
      return;
    }

    setScanState('loading');
    try {
      const identified = await productService.identifyProductFromImage(previewUrl);
      setMatchedProduct(identified);
      setEditedName(identified.name || '');
      setEditedCategory(identified.category || '');
      setSelectedProduct(identified);
      addRecentSearch({
        id: `srch-${Date.now()}`,
        query: identified.name,
        type: 'AI Scan',
        matches: 0,
        timeAgo: 'Just now',
        image: previewUrl,
      });
      setScanState('matched');
      showToast({
        title: 'Product identified',
        description: `${identified.name} — edit tag if needed.`,
        tone: 'success',
      });
    } catch (err) {
      setScanState('idle');
      setScanError(err?.message || 'Could not identify this photo. Try a clearer angle.');
    }
  };

  const handleFindSellers = () => {
    if (!matchedProduct) return;
    const confirmed = {
      ...matchedProduct,
      name: editedName.trim() || matchedProduct.name,
      category: editedCategory.trim() || matchedProduct.category,
      imageFile: isSampleSelection ? null : imageFile,
    };
    setSelectedProduct(confirmed);
    navigate('/customer/results', { state: { fromScan: true } });
  };

  const handleReset = () => {
    stopCamera();
    setPreviewUrl('');
    setImageFile(null);
    setFileName('');
    setIsSampleSelection(false);
    setScanError('');
    setScanState('idle');
    setMatchedProduct(null);
  };

  return (
    <AppShell role="customer" title="LocalLens Scan" subtitle="Snap a product to search nearby">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="sr-only"
        onChange={handleGalleryFile}
      />

      {/* Camera-first Viewfinder */}
      <div className="relative h-[42vh] min-h-[260px] w-full overflow-hidden rounded-[2rem] border border-white/10 bg-[#15151E]">
        {cameraActive ? (
          <video ref={videoRef} autoPlay playsInline muted className="h-full w-full object-cover" />
        ) : previewUrl ? (
          <img
            src={previewUrl}
            alt={fileName || 'Product preview'}
            className={cn(
              'h-full w-full object-contain p-8 transition-all duration-300',
              scanState === 'loading' && 'scale-[0.97] brightness-75'
            )}
          />
        ) : (
          <div className="flex h-full flex-col items-center justify-center px-8 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-violet-500/15 text-violet-300 ring-1 ring-inset ring-violet-400/30">
              <Camera className="h-8 w-8" />
            </div>
            <p className="mt-5 font-display text-lg font-bold text-white">Point at any product</p>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
              Take a photo or upload one from your gallery.
            </p>
          </div>
        )}

        {/* Google Lens-style Corner Brackets */}
        <div className="pointer-events-none absolute inset-6">
          <span className="absolute left-0 top-0 h-8 w-8 rounded-tl-2xl border-l-2 border-t-2 border-violet-400/80" />
          <span className="absolute right-0 top-0 h-8 w-8 rounded-tr-2xl border-r-2 border-t-2 border-violet-400/80" />
          <span className="absolute bottom-0 left-0 h-8 w-8 rounded-bl-2xl border-b-2 border-l-2 border-violet-400/80" />
          <span className="absolute bottom-0 right-0 h-8 w-8 rounded-br-2xl border-b-2 border-r-2 border-violet-400/80" />
        </div>

        {/* AI Scanning Laser Animation */}
        {scanState === 'loading' && (
          <div className="pointer-events-none absolute inset-0 bg-violet-950/35">
            <div className="animate-ll-scan-laser absolute inset-x-8 h-0.5 rounded-full bg-violet-400 shadow-[0_0_20px_6px_rgba(139,92,246,0.75)]" />
            <div className="absolute inset-x-0 bottom-6 flex justify-center">
              <span className="inline-flex items-center gap-2 rounded-full bg-[#0B0B10]/85 px-4 py-1.5 text-xs font-semibold text-violet-200 ring-1 ring-violet-400/40 backdrop-blur-md">
                <Sparkles className="h-3.5 w-3.5 animate-pulse text-violet-400" />
                AI identifying product...
              </span>
            </div>
          </div>
        )}

        {/* Reset X Button */}
        {(previewUrl || cameraActive) && scanState !== 'loading' && (
          <button
            type="button"
            onClick={handleReset}
            className="absolute right-3.5 top-3.5 flex h-9 w-9 items-center justify-center rounded-full bg-[#0B0B10]/75 text-white ring-1 ring-white/15 backdrop-blur-md hover:bg-[#0B0B10]"
            aria-label="Clear image"
          >
            <X className="h-4 w-4" />
          </button>
        )}

        <canvas ref={canvasRef} className="hidden" />
      </div>

      {/* Errors / Offline notice */}
      {!isOnline && (
        <div className="mb-3 flex items-center gap-2 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200">
          <WifiOff className="h-4 w-4 shrink-0 text-amber-400" />
          <span>You’re offline — AI scan needs internet. Saved searches stay available.</span>
        </div>
      )}
      {(cameraError || scanError) && (
        <div className="mt-3 flex items-start gap-2 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
          <span>{cameraError || scanError}</span>
        </div>
      )}

      {/* Editable AI Product Tag Card */}
      {scanState === 'matched' && matchedProduct ? (
        <div className="mt-4 rounded-3xl border border-violet-400/30 bg-[#15151E] p-4 shadow-[0_12px_40px_rgba(139,92,246,0.18)]">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-violet-300">
              <Pencil className="h-3 w-3" />
              Editable Product Tag
            </span>
            <span className="rounded-full bg-violet-500/20 px-2.5 py-0.5 text-[10px] font-bold text-violet-200">
              {matchedProduct.source === 'gemini' ? 'Gemini AI' : 'Sample'}
            </span>
          </div>

          <div className="mt-3 space-y-2.5">
            <input
              type="text"
              value={editedName}
              onChange={(e) => setEditedName(e.target.value)}
              aria-label="Product name"
              className="w-full rounded-xl border border-white/10 bg-[#0B0B10] px-3.5 py-2.5 text-sm font-semibold text-white placeholder:text-slate-500 focus:border-violet-400 focus:outline-none focus:ring-2 focus:ring-violet-500/25"
            />
            <input
              type="text"
              value={editedCategory}
              onChange={(e) => setEditedCategory(e.target.value)}
              aria-label="Product category"
              className="w-full rounded-xl border border-white/10 bg-[#0B0B10] px-3.5 py-2 text-xs text-slate-200 placeholder:text-slate-500 focus:border-violet-400 focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={handleFindSellers}
            className="mt-3.5 flex w-full items-center justify-center gap-2 rounded-2xl bg-violet-500 py-3.5 text-sm font-bold text-white shadow-[0_6px_24px_rgba(139,92,246,0.45)] transition-colors hover:bg-violet-400"
          >
            Find Nearby Sellers
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      ) : (
        /* Large Camera Shutter Controls */
        <div className="mt-5 flex items-center justify-center gap-6">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10 bg-[#15151E] text-slate-200 transition-colors hover:border-violet-400/50 hover:text-violet-300"
            title="Upload photo"
            aria-label="Upload photo"
          >
            <ImagePlus className="h-5 w-5" />
          </button>

          {cameraActive ? (
            <button
              type="button"
              onClick={captureFrame}
              className="animate-ll-violet-pulse flex h-[74px] w-[74px] items-center justify-center rounded-full bg-violet-500 text-white shadow-[0_0_28px_rgba(139,92,246,0.6)] ring-4 ring-violet-300/30 transition-transform active:scale-95"
              aria-label="Capture photo"
            >
              <Aperture className="h-8 w-8" />
            </button>
          ) : (
            <button
              type="button"
              disabled={scanState === 'loading'}
              onClick={handleIdentify}
              className="animate-ll-violet-pulse flex h-[74px] w-[74px] items-center justify-center rounded-full bg-violet-500 text-white shadow-[0_0_28px_rgba(139,92,246,0.6)] ring-4 ring-violet-300/30 transition-transform active:scale-95 disabled:opacity-60"
              aria-label={previewUrl ? 'Identify product' : 'Start camera'}
            >
              {previewUrl ? <Sparkles className="h-8 w-8" /> : <Camera className="h-8 w-8" />}
            </button>
          )}

          <button
            type="button"
            onClick={handleReset}
            className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10 bg-[#15151E] text-slate-200 transition-colors hover:border-violet-400/50 hover:text-violet-300"
            title="Reset"
            aria-label="Reset scanner"
          >
            <RotateCcw className="h-5 w-5" />
          </button>
        </div>
      )}

      <p className="mt-2.5 text-center text-[11px] font-medium text-slate-500">
        {cameraActive
          ? 'Tap shutter to capture'
          : previewUrl
            ? scanState === 'matched'
              ? 'Edit product tag above or retake photo'
              : 'Tap sparkle button to run AI scan'
            : 'Tap camera to scan · or pick a quick sample below'}
      </p>

      {/* Quick Sample Chips */}
      <div className="mt-5">
        <p className="mb-2 text-[10px] font-bold uppercase tracking-widest text-slate-500">
          Quick Try
        </p>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {SAMPLE_PRODUCTS.slice(0, 4).map((product) => (
            <button
              key={product.id}
              type="button"
              onClick={() => handleSamplePick(product)}
              className="flex shrink-0 items-center gap-2 rounded-2xl border border-white/[0.08] bg-[#15151E] px-2.5 py-2 text-left transition-colors hover:border-violet-400/40"
            >
              <img
                src={product.image}
                alt={product.name}
                className="h-8 w-8 rounded-lg bg-white/90 object-contain p-1"
              />
              <span className="max-w-[96px] truncate text-[11px] font-semibold text-slate-200">
                {product.category}
              </span>
            </button>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
