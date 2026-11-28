import React, { useState, useRef, useEffect } from 'react';
import {
  X,
  Download,
  Split,
  Columns,
  Sparkles,
  RotateCcw,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  PhotoItem,
  EnhancementSettings,
  OutputFormat,
  AspectRatioOption,
  WatermarkConfig,
} from '../types';
import { enhanceImageSource } from '../utils/imageEnhance';

interface BeforeAfterModalProps {
  photo: PhotoItem | null;
  onClose: () => void;
  onDownload: (photo: PhotoItem) => void;
  onUpdatePhoto: (updated: PhotoItem) => void;
  activeBatchSettings: EnhancementSettings;
  maxDimension: number;
  outputFormat: OutputFormat;
  outputQuality: number;
  aspectRatio?: AspectRatioOption;
  watermark?: WatermarkConfig;
  stripMetadata?: boolean;
}

export const BeforeAfterModal: React.FC<BeforeAfterModalProps> = ({
  photo,
  onClose,
  onDownload,
  onUpdatePhoto,
  activeBatchSettings,
  maxDimension,
  outputFormat,
  outputQuality,
  aspectRatio = 'original',
  watermark,
  stripMetadata = true,
}) => {
  const [sliderPosition, setSliderPosition] = useState(50);
  const [viewMode, setViewMode] = useState<'split' | 'sideBySide'>('split');
  const [zoom, setZoom] = useState(1);
  const [isProcessingLive, setIsProcessingLive] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const isDraggingRef = useRef(false);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    setModalError(null);
    setZoom(1);
  }, [photo?.id]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const resolveMimeType = (fmt: OutputFormat, sourceType: string) => {
    if (fmt !== 'original') return fmt;
    if (sourceType === 'image/png' || sourceType === 'image/webp' || sourceType === 'image/jpeg') {
      return sourceType;
    }
    return 'image/jpeg';
  };

  // If photo is not yet enhanced, allow the user to run live enhancement right inside the modal
  const handleEnhanceModalPhoto = async () => {
    if (!photo) return;
    const targetId = photo.id;
    setModalError(null);
    setIsProcessingLive(true);
    try {
      const img = new Image();
      img.src = photo.originalUrl;
      await new Promise((res, rej) => {
        img.onload = res;
        img.onerror = () => rej(new Error('Failed to load image source'));
      });

      const startTime = performance.now();
      const targetMime = resolveMimeType(outputFormat, photo.type);
      const res = await enhanceImageSource(
        img,
        photo.customSettings || activeBatchSettings,
        maxDimension,
        targetMime,
        outputQuality,
        {
          aspectRatio,
          watermark,
          stripMetadata,
          originalFile: photo.file,
        }
      );
      const processingTimeMs = performance.now() - startTime;

      if (!isMountedRef.current) {
        if (res.url.startsWith('blob:')) URL.revokeObjectURL(res.url);
        return;
      }

      if (photo.enhancedUrl?.startsWith('blob:')) {
        URL.revokeObjectURL(photo.enhancedUrl);
      }

      onUpdatePhoto({
        ...photo,
        id: targetId,
        enhancedUrl: res.url,
        enhancedBlob: res.blob,
        status: 'completed',
        progress: 100,
        processingTimeMs,
        dimensions: { width: res.width, height: res.height },
      });
    } catch (err: unknown) {
      console.error(err);
      if (isMountedRef.current) {
        setModalError(err instanceof Error ? err.message : 'Failed to enhance photo');
      }
    } finally {
      if (isMountedRef.current) {
        setIsProcessingLive(false);
      }
    }
  };

  const updateSliderFromClientX = (clientX: number) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    if (rect.width <= 0) return;
    const x = Math.max(0, Math.min(clientX - rect.left, rect.width));
    const percent = Math.round((x / rect.width) * 100);
    setSliderPosition(percent);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    isDraggingRef.current = true;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    updateSliderFromClientX(e.clientX);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current) return;
    updateSliderFromClientX(e.clientX);
  };

  useEffect(() => {
    const handleGlobalMouseUp = () => {
      isDraggingRef.current = false;
    };
    window.addEventListener('pointerup', handleGlobalMouseUp);
    return () => window.removeEventListener('pointerup', handleGlobalMouseUp);
  }, []);

  if (!photo) return null;

  const originalSrc = photo.originalUrl;
  const enhancedSrc = photo.enhancedUrl || photo.originalUrl;
  const isEnhanced = !!photo.enhancedUrl;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-md p-4 sm:p-6">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-6xl max-h-[92vh] flex flex-col overflow-hidden shadow-2xl">
        {/* Modal Top Bar */}
        <div className="flex items-center justify-between gap-2 px-4 sm:px-6 py-3.5 sm:py-4 border-b border-slate-800 bg-slate-950/60">
          <div className="flex items-center gap-3 min-w-0">
            <h3 className="text-sm font-semibold text-slate-100 truncate max-w-[160px] sm:max-w-md">
              {photo.name}
            </h3>
            <div className="hidden md:flex items-center gap-2 text-xs text-slate-400 font-mono shrink-0">
              {photo.dimensions && (
                <span>
                  {photo.dimensions.width}×{photo.dimensions.height}
                </span>
              )}
              {photo.processingTimeMs && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-emerald-400">
                    Rendered in {Math.round(photo.processingTimeMs)}ms
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Action Tools */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* View Mode Toggle */}
            <div className="hidden sm:flex items-center gap-1 p-1 bg-slate-800/80 rounded-lg text-xs">
              <button
                type="button"
                onClick={() => setViewMode('split')}
                className={`px-2.5 py-1 rounded transition-colors cursor-pointer flex items-center gap-1 ${
                  viewMode === 'split' ? 'bg-cyan-500 text-slate-950 font-medium' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Split className="w-3.5 h-3.5" />
                <span>Split Slider</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('sideBySide')}
                className={`px-2.5 py-1 rounded transition-colors cursor-pointer flex items-center gap-1 ${
                  viewMode === 'sideBySide' ? 'bg-cyan-500 text-slate-950 font-medium' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Columns className="w-3.5 h-3.5" />
                <span>Side by Side</span>
              </button>
            </div>

            {/* Zoom Controls */}
            <div className="flex items-center gap-1 bg-slate-800/80 rounded-lg p-1 text-xs">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.75, z - 0.25))}
                className="p-1 hover:text-white text-slate-400 rounded cursor-pointer"
                title="Zoom Out"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <span className="px-1 font-mono text-[11px] text-slate-300">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(2.5, z + 0.25))}
                className="p-1 hover:text-white text-slate-400 rounded cursor-pointer"
                title="Zoom In"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Download single button */}
            {isEnhanced && (
              <button
                type="button"
                disabled={isProcessingLive}
                onClick={() => onDownload(photo)}
                className="px-2.5 sm:px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-medium rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer"
                title="Download Enhanced Photo"
              >
                <Download className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Download</span>
              </button>
            )}

            {/* Close */}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close comparison modal"
              className="p-1.5 hover:bg-slate-800 text-slate-400 hover:text-slate-100 rounded-lg transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Main Viewport */}
        <div className="flex-1 bg-slate-950 overflow-auto p-4 flex relative select-none">
          {modalError && (
            <div className="absolute top-6 z-40 bg-rose-950/90 border border-rose-700/80 text-rose-200 px-4 py-2 rounded-xl shadow-xl text-xs">
              {modalError}
            </div>
          )}

          {!isEnhanced && !modalError && (
            <div className="absolute top-6 z-30 bg-slate-900/90 border border-slate-700/80 px-4 py-2.5 rounded-xl shadow-xl flex items-center gap-3">
              <span className="text-xs text-slate-300">This photo has not been enhanced yet.</span>
              <button
                type="button"
                disabled={isProcessingLive}
                onClick={handleEnhanceModalPhoto}
                className="px-3 py-1.5 bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-semibold text-xs rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{isProcessingLive ? 'Enhancing...' : 'Enhance Now'}</span>
              </button>
            </div>
          )}

          {viewMode === 'split' ? (
            /* Split Curtain Slider View */
            <div
              ref={containerRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              className="m-auto relative max-w-full max-h-[70vh] rounded-lg overflow-hidden cursor-ew-resize touch-none border border-slate-800 shadow-2xl"
              style={{
                transform: `scale(${zoom})`,
                transformOrigin: 'center center',
                transition: 'transform 0.15s ease-out',
              }}
            >
              {/* Background: Enhanced Photo */}
              <img
                src={enhancedSrc}
                alt="Enhanced"
                referrerPolicy="no-referrer"
                className="max-h-[70vh] w-auto object-contain block pointer-events-none"
                draggable={false}
              />

              {/* Foreground: Original Photo (Pixel-locked via clipPath) */}
              <div
                className="absolute inset-0 pointer-events-none"
                style={{ clipPath: `inset(0 ${100 - sliderPosition}% 0 0)` }}
              >
                <img
                  src={originalSrc}
                  alt="Original"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain block pointer-events-none"
                  draggable={false}
                />
              </div>

              {/* Split Line & Handle */}
              <div
                className="absolute top-0 bottom-0 w-0.5 bg-white pointer-events-none z-20 shadow-[0_0_12px_rgba(0,0,0,0.8)]"
                style={{ left: `${sliderPosition}%` }}
              >
                <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-8 h-8 rounded-full bg-white text-slate-900 flex items-center justify-center shadow-lg border border-slate-200">
                  <Split className="w-4 h-4" />
                </div>
              </div>

              {/* Corner Watermarks */}
              <div className="absolute bottom-3 left-3 bg-slate-950/70 backdrop-blur-sm px-2 py-0.5 rounded text-[11px] text-slate-300 font-mono pointer-events-none z-10">
                Original
              </div>
              <div className="absolute bottom-3 right-3 bg-slate-950/70 backdrop-blur-sm px-2 py-0.5 rounded text-[11px] text-cyan-300 font-mono pointer-events-none z-10">
                Enhanced
              </div>
            </div>
          ) : (
            /* Side-by-Side View */
            <div
              className="m-auto grid grid-cols-1 md:grid-cols-2 gap-4 max-w-full max-h-[70vh]"
              style={{
                transform: `scale(${zoom})`,
                transformOrigin: 'center center',
                transition: 'transform 0.15s ease-out',
              }}
            >
              {/* Original */}
              <div className="relative border border-slate-800 rounded-lg overflow-hidden bg-slate-900/60 flex items-center justify-center">
                <img
                  src={originalSrc}
                  alt="Original"
                  referrerPolicy="no-referrer"
                  className="max-h-[65vh] w-auto object-contain"
                />
                <span className="absolute bottom-3 left-3 bg-slate-950/80 px-2 py-0.5 rounded text-xs font-mono text-slate-300">
                  Before (Original)
                </span>
              </div>

              {/* Enhanced */}
              <div className="relative border border-slate-800 rounded-lg overflow-hidden bg-slate-900/60 flex items-center justify-center">
                <img
                  src={enhancedSrc}
                  alt="Enhanced"
                  referrerPolicy="no-referrer"
                  className="max-h-[65vh] w-auto object-contain"
                />
                <span className="absolute bottom-3 left-3 bg-slate-950/80 px-2 py-0.5 rounded text-xs font-mono text-cyan-300">
                  After (Enhanced)
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3 border-t border-slate-800 bg-slate-950/60 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-400">
          <div className="flex items-center gap-3">
            <span>Tip: Drag the vertical split handle left or right to inspect pixel improvements.</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleEnhanceModalPhoto}
              disabled={isProcessingLive}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Re-run with Batch Formula</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-100 rounded-lg transition-colors cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
