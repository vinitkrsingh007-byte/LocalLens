import { useRef, useState } from 'react';
import { UploadCloud, Image as ImageIcon, X, AlertCircle, RefreshCw } from 'lucide-react';
import { validateImageFile } from '../utils/validators';
import { cn } from '../utils/formatters';

export default function UploadBox({
  previewUrl,
  fileName,
  onFileSelect,
  onClear,
  title = 'Upload a product photo',
  description = 'Drag and drop JPG, PNG, or WebP (max 8 MB)',
  compact = false,
  className = '',
}) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState('');

  const handleFile = (file) => {
    if (!file) return;
    const validationError = validateImageFile(file);
    if (validationError) {
      setError(validationError);
      return;
    }
    setError('');
    const objectUrl = URL.createObjectURL(file);
    onFileSelect?.(file, objectUrl);
  };

  const onDrop = (event) => {
    event.preventDefault();
    setDragging(false);
    const file = event.dataTransfer.files?.[0];
    handleFile(file);
  };

  const onInputChange = (event) => {
    const file = event.target.files?.[0];
    handleFile(file);
    event.target.value = '';
  };

  return (
    <div className={cn('w-full', className)}>
      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="sr-only"
        onChange={onInputChange}
      />

      {previewUrl ? (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div className="relative flex aspect-[16/10] w-full items-center justify-center bg-[#F4F5F7]">
            <img
              src={previewUrl}
              alt={fileName || 'Selected product preview'}
              className="h-full w-full object-contain p-4"
            />
            {onClear && (
              <button
                type="button"
                onClick={onClear}
                className="absolute right-3 top-3 inline-flex h-8 w-8 items-center justify-center rounded-full bg-white text-slate-700 shadow-sm ring-1 ring-slate-200 transition-colors hover:bg-rose-50 hover:text-brand-600"
                aria-label="Remove image"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-4 py-3">
            <div className="flex min-w-0 items-center gap-2 text-xs text-slate-600">
              <ImageIcon className="h-4 w-4 shrink-0 text-brand-500" />
              <span className="truncate font-medium">{fileName || 'Product photo ready'}</span>
            </div>
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-brand-600 transition-colors hover:bg-brand-50"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Replace
            </button>
          </div>
        </div>
      ) : (
        <div
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              inputRef.current?.click();
            }
          }}
          className={cn(
            'group flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed text-center transition-all duration-150',
            compact ? 'px-4 py-7' : 'px-6 py-12',
            dragging
              ? 'border-brand-500 bg-brand-50/70'
              : 'border-slate-300 bg-slate-50/60 hover:border-brand-400 hover:bg-brand-50/30'
          )}
        >
          <div
            className={cn(
              'flex items-center justify-center rounded-2xl bg-white text-brand-600 shadow-sm ring-1 ring-slate-200/80 transition-transform duration-150 group-hover:scale-105',
              compact ? 'h-11 w-11' : 'h-14 w-14'
            )}
          >
            <UploadCloud className={compact ? 'h-5 w-5' : 'h-6 w-6'} strokeWidth={2} />
          </div>
          <p className={cn('mt-3.5 font-semibold text-slate-900', compact ? 'text-sm' : 'text-base')}>
            {title}
          </p>
          <p className="mt-1 max-w-xs text-xs text-slate-500">{description}</p>
          <span className="mt-4 inline-flex items-center rounded-xl bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 shadow-sm ring-1 ring-slate-200 transition-colors group-hover:bg-brand-600 group-hover:text-white group-hover:ring-brand-600">
            Browse Files
          </span>
        </div>
      )}

      {error && (
        <p className="mt-2.5 flex items-center gap-1.5 text-xs font-medium text-rose-600">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
        </p>
      )}
    </div>
  );
}
