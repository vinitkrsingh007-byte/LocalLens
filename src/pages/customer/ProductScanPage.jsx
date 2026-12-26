import { useState, useRef, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Camera,
  UploadCloud,
  Sparkles,
  ArrowRight,
  StopCircle,
  Aperture,
  RotateCcw,
  Info,
  AlertCircle,
} from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import UploadBox from '../../components/UploadBox';
import LoadingState from '../../components/LoadingState';
import StatusBadge from '../../components/StatusBadge';
import { SAMPLE_PRODUCTS } from '../../data/mockData';
import { productService } from '../../services/discoveryService';
import { useLocalLens } from '../../hooks/useLocalLensState';
import { useToast } from '../../hooks/useToast';
import { cn, formatCurrency } from '../../utils/formatters';

const RECOGNITION_STEPS = [
  'Optimizing photo for secure upload',
  'Analyzing product with Gemini Vision API',
  'Preparing local shop enquiry details',
];

export default function ProductScanPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { setSelectedProduct, addRecentSearch } = useLocalLens();

  const [mode, setMode] = useState('upload'); // 'upload' | 'camera'
  const [previewUrl, setPreviewUrl] = useState(location.state?.previewUrl || '');
  const [fileName, setFileName] = useState(location.state?.fileName || '');
  const [isSampleSelection, setIsSampleSelection] = useState(false);
  const [scanState, setScanState] = useState('idle'); // 'idle' | 'loading' | 'matched'
  const [activeStep, setActiveStep] = useState(0);
  const [scanError, setScanError] = useState('');
  const [matchedProduct, setMatchedProduct] = useState(null);

  // Camera refs & state
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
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
      setCameraError(
        'Camera capture is not supported in this browser. Switch to Upload Image or pick a sample product below.'
      );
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
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      }, 50);
    } catch {
      setCameraError(
        'Camera permission was denied or no camera device was detected. You can upload an image or select a sample product instead.'
      );
    }
  };

  const captureFrame = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/png');
    setPreviewUrl(dataUrl);
    setFileName(`camera-capture-${Date.now()}.png`);
    setIsSampleSelection(false);
    setScanError('');
    setScanState('idle');
    setMatchedProduct(null);
    stopCamera();
    showToast({
      title: 'Photo captured',
      description: 'Review your preview and click Identify Product.',
      tone: 'success',
    });
  };

  const handleFileSelect = (file, url) => {
    setPreviewUrl(url);
    setFileName(file.name);
    setIsSampleSelection(false);
    setScanError('');
    setScanState('idle');
    setMatchedProduct(null);
  };

  const handleSamplePick = (product) => {
    stopCamera();
    setPreviewUrl(product.image);
    setFileName(`${product.name} (sample)`);
    setIsSampleSelection(true);
    setScanError('');
    setScanState('matched');
    setMatchedProduct({ ...product, source: 'sample' });
    setSelectedProduct(product);
  };

  const handleIdentify = async () => {
    if (!previewUrl) {
      showToast({
        title: 'No image selected',
        description: 'Upload a photo, capture one with the camera, or choose a sample item.',
        tone: 'info',
      });
      return;
    }

    setScanError('');

    if (isSampleSelection) {
      const sampleMatch =
        SAMPLE_PRODUCTS.find((p) => fileName.includes(p.name)) || SAMPLE_PRODUCTS[0];
      setMatchedProduct({ ...sampleMatch, source: 'sample' });
      setSelectedProduct(sampleMatch);
      setScanState('matched');
      return;
    }

    setScanState('loading');
    setActiveStep(0);
    const stepTimer = window.setTimeout(() => setActiveStep(1), 500);

    try {
      const identified = await productService.identifyProductFromImage(previewUrl);
      setActiveStep(2);
      setMatchedProduct(identified);
      setSelectedProduct(identified);
      addRecentSearch({
        id: `srch-${Date.now()}`,
        query: identified.name,
        type: mode === 'camera' ? 'Camera Scan' : 'AI Photo Scan',
        matches: 0,
        timeAgo: 'Just now',
        image: previewUrl,
      });
      setScanState('matched');
      showToast({
        title: 'Product identified',
        description: `Detected ${identified.name} (${identified.category}).`,
        tone: 'success',
      });
    } catch (err) {
      setScanState('idle');
      setScanError(err?.message || 'Could not identify this product image.');
      showToast({
        title: 'Scan unavailable',
        description: err?.message || 'Please try again or choose a sample product.',
        tone: 'info',
      });
    } finally {
      window.clearTimeout(stepTimer);
    }
  };

  const handleReset = () => {
    stopCamera();
    setPreviewUrl('');
    setFileName('');
    setIsSampleSelection(false);
    setScanError('');
    setScanState('idle');
    setMatchedProduct(null);
  };

  return (
    <DashboardLayout
      role="customer"
      title="Scan Product"
      subtitle="Upload or capture a photo to preview visual discovery"
    >
      <div className="mb-5 flex items-start gap-2.5 rounded-2xl border border-brand-200/70 bg-brand-50/60 px-4 py-3 text-xs text-brand-900">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
        <span>
          <strong>Secure Gemini Vision API:</strong> Uploaded photos are sent to{' '}
          <code>/api/identify-product</code> on the server so your Gemini API key is never exposed
          in the browser. Requires <code>GEMINI_API_KEY</code> on Vercel (or{' '}
          <code>vercel dev</code> locally).
        </span>
      </div>

      {scanError && (
        <div className="mb-5 flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <span>{scanError}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Input Controls */}
        <div className="space-y-6 lg:col-span-7">
          <div className="card p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">Product Image Input</h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Choose file upload or live camera capture
                </p>
              </div>

              <div className="inline-flex rounded-xl bg-slate-100 p-1">
                <button
                  type="button"
                  onClick={() => {
                    stopCamera();
                    setMode('upload');
                  }}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all',
                    mode === 'upload'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-500 hover:text-slate-700'
                  )}
                >
                  <UploadCloud className="h-3.5 w-3.5" />
                  Upload
                </button>
                <button
                  type="button"
                  onClick={() => setMode('camera')}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all',
                    mode === 'camera'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-500 hover:text-slate-700'
                  )}
                >
                  <Camera className="h-3.5 w-3.5" />
                  Camera
                </button>
              </div>
            </div>

            <div className="mt-5">
              {mode === 'upload' ? (
                <UploadBox
                  previewUrl={previewUrl}
                  fileName={fileName}
                  onFileSelect={handleFileSelect}
                  onClear={handleReset}
                  title="Upload a clear product photo"
                  description="Drag & drop JPG, PNG, or WebP (max 8 MB). Centered photos work best."
                />
              ) : (
                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-900">
                  <div className="relative flex aspect-[16/10] w-full items-center justify-center">
                    {cameraActive ? (
                      <>
                        <video
                          ref={videoRef}
                          autoPlay
                          playsInline
                          muted
                          className="h-full w-full object-cover"
                        />
                        {/* Clean framing reticle */}
                        <div className="pointer-events-none absolute inset-8 rounded-2xl border-2 border-white/60 sm:inset-12">
                          <span className="absolute left-1/2 top-2 -translate-x-1/2 rounded-full bg-slate-900/70 px-3 py-1 text-[11px] font-medium text-white">
                            Center product inside frame
                          </span>
                        </div>
                      </>
                    ) : previewUrl ? (
                      <img
                        src={previewUrl}
                        alt="Captured preview"
                        className="h-full w-full bg-[#F4F5F7] object-contain p-4"
                      />
                    ) : (
                      <div className="px-6 text-center text-slate-300">
                        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10 text-white">
                          <Camera className="h-7 w-7" />
                        </div>
                        <p className="mt-4 text-sm font-semibold text-white">
                          Camera viewfinder ready
                        </p>
                        <p className="mt-1 max-w-xs text-xs text-slate-400">
                          Click Start Camera to grant browser camera access and capture a product.
                        </p>
                      </div>
                    )}
                    <canvas ref={canvasRef} className="hidden" />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2.5 bg-white px-4 py-3">
                    {!cameraActive ? (
                      <>
                        <button type="button" onClick={startCamera} className="btn-primary py-2">
                          <Camera className="h-4 w-4" />
                          {previewUrl ? 'Retake with Camera' : 'Start Camera'}
                        </button>
                        {previewUrl && (
                          <button type="button" onClick={handleReset} className="btn-secondary py-2">
                            <RotateCcw className="h-4 w-4" />
                            Clear
                          </button>
                        )}
                      </>
                    ) : (
                      <>
                        <button type="button" onClick={captureFrame} className="btn-primary py-2">
                          <Aperture className="h-4 w-4" />
                          Capture Photo
                        </button>
                        <button type="button" onClick={stopCamera} className="btn-secondary py-2">
                          <StopCircle className="h-4 w-4" />
                          Stop Camera
                        </button>
                      </>
                    )}
                  </div>
                </div>
              )}

              {mode === 'camera' && cameraError && (
                <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                  <span>{cameraError}</span>
                </div>
              )}
            </div>

            {/* Identify CTA */}
            <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-5">
              <button
                type="button"
                onClick={handleIdentify}
                disabled={scanState === 'loading'}
                className="btn-primary flex-1 py-3 sm:flex-none sm:px-7"
              >
                <Sparkles className="h-4 w-4" />
                {scanState === 'loading' ? 'Identifying...' : 'Identify Product'}
              </button>
              {previewUrl && scanState !== 'loading' && (
                <button type="button" onClick={handleReset} className="btn-secondary py-3">
                  Reset Image
                </button>
              )}
            </div>
          </div>

          {/* Sample picker for instant preview */}
          <div className="card p-5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900">Try with a sample product</h3>
              <span className="text-[11px] font-medium text-slate-400">Instant preview</span>
            </div>
            <div className="mt-3.5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {SAMPLE_PRODUCTS.slice(0, 4).map((product) => {
                const selected = previewUrl === product.image;
                return (
                  <button
                    key={product.id}
                    type="button"
                    onClick={() => handleSamplePick(product)}
                    className={cn(
                      'rounded-xl border p-2 text-left transition-all',
                      selected
                        ? 'border-brand-500 bg-brand-50/40 ring-2 ring-brand-500/15'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    )}
                  >
                    <div className="aspect-[4/3] overflow-hidden rounded-lg bg-[#F4F5F7]">
                      <img
                        src={product.image}
                        alt={product.name}
                        className="h-full w-full object-contain p-1.5"
                      />
                    </div>
                    <p className="mt-2 truncate text-[11px] font-semibold text-slate-800">
                      {product.name}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Preview & Recognition Output */}
        <div className="lg:col-span-5">
          {scanState === 'loading' ? (
            <LoadingState
              title="Analyzing product image..."
              description="Previewing the Phase 1 recognition pipeline before matching nearby shops."
              steps={RECOGNITION_STEPS}
              activeStep={activeStep}
            />
          ) : scanState === 'matched' && matchedProduct ? (
            <div className="card overflow-hidden">
              <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-brand-600" />
                  <span className="text-sm font-bold text-slate-900">
                    {matchedProduct.source === 'gemini' ? 'AI Match Result' : 'Sample Match Result'}
                  </span>
                </div>
                <StatusBadge
                  status={matchedProduct.source === 'gemini' ? 'active' : 'sample'}
                  label={matchedProduct.source === 'gemini' ? 'Gemini AI' : 'Sample'}
                />
              </div>

              <div className="bg-[#F4F5F7] p-6">
                <img
                  src={matchedProduct.image}
                  alt={matchedProduct.name}
                  className="mx-auto h-44 w-full max-w-xs object-contain"
                />
              </div>

              <div className="p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-brand-600 px-2.5 py-0.5 text-xs font-semibold text-white">
                    {matchedProduct.matchScore}% sample confidence
                  </span>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                    {matchedProduct.category}
                  </span>
                </div>

                <h3 className="mt-3 text-xl font-bold text-slate-900">{matchedProduct.name}</h3>
                <p className="mt-1 text-xs font-medium text-slate-500">
                  {matchedProduct.brand}
                  {matchedProduct.sku ? ` · SKU ${matchedProduct.sku}` : ''}
                </p>
                <p className="mt-3 text-sm leading-relaxed text-slate-600">
                  {matchedProduct.description}
                </p>
                {Array.isArray(matchedProduct.suggestedKeywords) &&
                  matchedProduct.suggestedKeywords.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {matchedProduct.suggestedKeywords.map((kw) => (
                        <span
                          key={kw}
                          className="rounded-full bg-brand-50 px-2.5 py-0.5 text-[11px] font-medium text-brand-700"
                        >
                          {kw}
                        </span>
                      ))}
                    </div>
                  )}

                <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3.5">
                  <div>
                    <p className="text-[11px] font-medium text-slate-500">
                      {matchedProduct.priceRange ? 'Local price range' : 'Category'}
                    </p>
                    <p className="mt-0.5 text-sm font-bold text-slate-900">
                      {matchedProduct.priceRange
                        ? `${formatCurrency(matchedProduct.priceRange.min)} – ${formatCurrency(matchedProduct.priceRange.max)}`
                        : matchedProduct.category}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] font-medium text-slate-500">Next step</p>
                    <p className="mt-0.5 text-sm font-bold text-brand-600">
                      Ask live shops
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => navigate('/customer/results')}
                  className="btn-primary mt-5 w-full py-3"
                >
                  View Nearby Sellers
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          ) : (
            <div className="card p-6">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
                <Sparkles className="h-6 w-6" />
              </div>
              <h3 className="mt-4 text-base font-bold text-slate-900">
                Recognition Preview Area
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-500">
                Once you upload or capture a product photo and click{' '}
                <strong className="font-semibold text-slate-700">Identify Product</strong>, the
                detected product summary and local match actions appear here.
              </p>

              <div className="mt-5 space-y-2.5 border-t border-slate-100 pt-5 text-xs text-slate-600">
                <p className="font-semibold text-slate-800">Tips for better local matches</p>
                <div className="flex items-start gap-2">
                  <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500" />
                  <span>Place the product in clear lighting with minimal clutter.</span>
                </div>
                <div className="flex items-start gap-2">
                  <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500" />
                  <span>Capture front labels or logos when available.</span>
                </div>
                <div className="flex items-start gap-2">
                  <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500" />
                  <span>Use the sample product buttons to test the flow anytime.</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
