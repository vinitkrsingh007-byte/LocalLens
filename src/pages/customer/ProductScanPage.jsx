import { useState, useRef, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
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
import { PRESS_TAP, triggerHaptic } from '../../lib/motion';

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
    <AppShell role="customer" title="Scan a product" subtitle="Snap or upload to check local stock">
      <div className="px-4 py-4">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="sr-only"
          onChange={handleGalleryFile}
        />

        {/* Offline notice */}
        {!isOnline && (
          <div className="mb-3 flex items-center gap-2 rounded-xl bg-amber-50 px-3 py-2.5 text-xs font-medium text-amber-900">
            <WifiOff size={16} className="shrink-0 text-amber-700" />
            <span>You’re offline — AI scan needs internet. Saved searches stay available.</span>
          </div>
        )}

        {/* Camera-first Viewfinder */}
        <div className="relative h-[40vh] min-h-[260px] w-full overflow-hidden rounded-3xl border border-gray-200 bg-ivory">
          {cameraActive ? (
            <video ref={videoRef} autoPlay playsInline muted className="h-full w-full object-cover" />
          ) : previewUrl ? (
            <img
              src={previewUrl}
              alt={fileName || 'Product preview'}
              className={cn(
                'h-full w-full bg-ivory object-contain p-6 transition-all duration-300',
                scanState === 'loading' && 'scale-[0.97] brightness-90'
              )}
            />
          ) : (
            <div className="flex h-full flex-col items-center justify-center bg-ivory px-6 text-center">
              <div className="grid size-16 place-items-center rounded-2xl bg-brand-600 text-limeaccent-300 shadow-sm">
                <Camera size={32} strokeWidth={1.75} />
              </div>
              <p className="mt-4 font-display text-lg font-extrabold text-charcoal">
                Point at any product
              </p>
              <p className="mt-1 text-sm text-muted">
                Take a photo or choose one from your gallery.
              </p>
            </div>
          )}

          {/* Viewfinder Corner Brackets */}
          <div className="pointer-events-none absolute inset-5">
            <span className="absolute left-0 top-0 h-8 w-8 rounded-tl-2xl border-l-2 border-t-2 border-brand-600" />
            <span className="absolute right-0 top-0 h-8 w-8 rounded-tr-2xl border-r-2 border-t-2 border-brand-600" />
            <span className="absolute bottom-0 left-0 h-8 w-8 rounded-bl-2xl border-b-2 border-l-2 border-brand-600" />
            <span className="absolute bottom-0 right-0 h-8 w-8 rounded-br-2xl border-b-2 border-r-2 border-brand-600" />
          </div>

          {/* AI Scanning Laser Animation */}
          {scanState === 'loading' && (
            <div className="pointer-events-none absolute inset-0 bg-brand-600/20">
              <div className="animate-ll-scan-laser absolute inset-x-8 h-1 rounded-full bg-limeaccent-300 shadow-[0_0_18px_4px_rgba(183,227,107,0.85)]" />
              <div className="absolute inset-x-0 bottom-5 flex justify-center">
                <span className="inline-flex items-center gap-2 rounded-full bg-brand-600 px-4 py-1.5 text-xs font-semibold text-white shadow-md">
                  <Sparkles size={14} className="animate-pulse text-limeaccent-300" />
                  Identifying product...
                </span>
              </div>
            </div>
          )}

          {/* Clear Preview Button */}
          {(previewUrl || cameraActive) && scanState !== 'loading' && (
            <button
              type="button"
              onClick={handleReset}
              className="absolute right-3 top-3 grid size-11 place-items-center rounded-full bg-white text-charcoal shadow-md active:bg-ivory"
              aria-label="Clear image"
            >
              <X size={20} />
            </button>
          )}

          <canvas ref={canvasRef} className="hidden" />
        </div>

        {/* Camera / Scan Errors */}
        {(cameraError || scanError) && (
          <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs font-medium text-amber-900">
            <AlertCircle size={16} className="mt-0.5 shrink-0 text-amber-700" />
            <span>{cameraError || scanError}</span>
          </div>
        )}

        {/* Editable AI Product Tag Card */}
        {scanState === 'matched' && matchedProduct ? (
          <div className="mt-4 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-600">
                <Pencil size={14} />
                Confirm product details
              </span>
              <span className="rounded-full bg-limeaccent-100 px-2.5 py-0.5 text-[11px] font-semibold text-brand-600">
                {matchedProduct.source === 'gemini' ? 'AI match' : 'Sample'}
              </span>
            </div>

            <div className="mt-3 space-y-2.5">
              <div>
                <label htmlFor="scan-product-name" className="mb-1 block text-xs font-semibold text-muted">
                  Product name
                </label>
                <input
                  id="scan-product-name"
                  type="text"
                  value={editedName}
                  onChange={(e) => setEditedName(e.target.value)}
                  className="h-12 w-full rounded-xl border border-gray-200 bg-ivory px-3.5 text-base font-semibold text-charcoal outline-none focus:border-brand-600 focus:bg-white"
                />
              </div>
              <div>
                <label htmlFor="scan-product-cat" className="mb-1 block text-xs font-semibold text-muted">
                  Category
                </label>
                <input
                  id="scan-product-cat"
                  type="text"
                  value={editedCategory}
                  onChange={(e) => setEditedCategory(e.target.value)}
                  className="h-11 w-full rounded-xl border border-gray-200 bg-ivory px-3.5 text-sm text-charcoal outline-none focus:border-brand-600 focus:bg-white"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={handleFindSellers}
              className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand-600 text-sm font-semibold text-white active:bg-brand-700"
            >
              Find nearby shops
              <ArrowRight size={18} />
            </button>
          </div>
        ) : (
          /* Camera Shutter Controls (>= 44px tap targets) */
          <div className="mt-5 flex items-center justify-center gap-5">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex h-12 w-12 items-center justify-center rounded-2xl border border-gray-200 bg-white text-charcoal active:bg-ivory"
              aria-label="Upload photo from gallery"
            >
              <ImagePlus size={22} />
            </button>

            {cameraActive ? (
              <motion.button
                type="button"
                whileTap={PRESS_TAP}
                onClick={() => {
                  triggerHaptic('medium');
                  captureFrame();
                }}
                className="flex size-[72px] items-center justify-center rounded-full bg-brand-600 text-limeaccent-300 shadow-lg ring-4 ring-limeaccent-200"
                aria-label="Capture photo"
              >
                <Aperture size={34} />
              </motion.button>
            ) : (
              <motion.button
                type="button"
                whileTap={PRESS_TAP}
                disabled={scanState === 'loading'}
                onClick={() => {
                  triggerHaptic('light');
                  handleIdentify();
                }}
                className="flex size-[72px] items-center justify-center rounded-full bg-brand-600 text-limeaccent-300 shadow-lg ring-4 ring-limeaccent-200 disabled:opacity-60"
                aria-label={previewUrl ? 'Identify product' : 'Start camera'}
              >
                {previewUrl ? <Sparkles size={32} /> : <Camera size={32} />}
              </motion.button>
            )}

            <button
              type="button"
              onClick={handleReset}
              className="flex h-12 w-12 items-center justify-center rounded-2xl border border-gray-200 bg-white text-charcoal active:bg-ivory"
              aria-label="Reset scanner"
            >
              <RotateCcw size={20} />
            </button>
          </div>
        )}

        <p className="mt-2.5 text-center text-xs font-medium text-muted">
          {cameraActive
            ? 'Tap shutter to capture'
            : previewUrl
              ? scanState === 'matched'
                ? 'Edit product tag above or retake photo'
                : 'Tap sparkle button to run AI scan'
              : 'Tap camera to scan · or pick a quick sample below'}
        </p>

        {/* Quick Sample Chips */}
        <div className="mt-6">
          <p className="mb-2.5 text-xs font-bold uppercase tracking-wider text-muted">
            Quick try
          </p>
          <div className="no-scrollbar flex gap-2.5 overflow-x-auto pb-1">
            {SAMPLE_PRODUCTS.slice(0, 4).map((product) => (
              <button
                key={product.id}
                type="button"
                onClick={() => handleSamplePick(product)}
                className="flex min-h-[48px] shrink-0 items-center gap-2 rounded-2xl border border-gray-200 bg-white px-3 py-2 text-left active:bg-ivory"
              >
                <img
                  src={product.image}
                  alt={product.name}
                  className="size-8 rounded-lg bg-ivory object-contain p-0.5"
                />
                <span className="max-w-[100px] truncate text-xs font-semibold text-charcoal">
                  {product.category}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
