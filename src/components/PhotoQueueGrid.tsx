import React, { useState, useEffect } from 'react';
import {
  Download,
  Eye,
  Trash2,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  Clock,
} from 'lucide-react';
import { PhotoItem } from '../types';

interface PhotoQueueGridProps {
  photos: PhotoItem[];
  showOriginalGlobal: boolean;
  onToggleShowOriginal: (show: boolean) => void;
  onInspect: (photo: PhotoItem) => void;
  onRemove: (id: string) => void;
  onRequeue: (id: string) => void;
  onDownloadSingle: (photo: PhotoItem) => void;
}

export const PhotoQueueGrid: React.FC<PhotoQueueGridProps> = ({
  photos,
  showOriginalGlobal,
  onToggleShowOriginal,
  onInspect,
  onRemove,
  onRequeue,
  onDownloadSingle,
}) => {
  const [filter, setFilter] = useState<'all' | 'completed' | 'queued' | 'failed'>('all');
  const [page, setPage] = useState(1);
  const pageSize = 24;

  const completedTotal = photos.filter((p) => p.status === 'completed').length;
  const failedTotal = photos.filter((p) => p.status === 'failed').length;

  useEffect(() => {
    if (filter === 'failed' && failedTotal === 0) {
      setFilter('all');
      setPage(1);
    }
  }, [filter, failedTotal]);

  const filteredPhotos = photos.filter((p) => {
    if (filter === 'completed') return p.status === 'completed';
    if (filter === 'queued') return p.status === 'queued' || p.status === 'processing';
    if (filter === 'failed') return p.status === 'failed';
    return true;
  });

  const totalPages = Math.max(1, Math.ceil(filteredPhotos.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const paginatedPhotos = filteredPhotos.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <div className="mt-6">
      {/* Header filter & count bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 mb-4">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="font-semibold text-slate-100">Batch Queue</span>
          <span className="text-slate-500 font-mono">({photos.length} total)</span>

          {/* Master Global Before / After Toggle (Simple & Direct) */}
          {completedTotal > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 sm:ml-2 sm:pl-3 sm:border-l border-slate-800">
              <span className="text-slate-400 font-medium">Compare All:</span>
              <div className="flex items-center p-0.5 bg-slate-900 border border-slate-800 rounded-lg text-xs">
                <button
                  type="button"
                  onClick={() => onToggleShowOriginal(false)}
                  className={`px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                    !showOriginalGlobal
                      ? 'bg-cyan-500 text-slate-950 font-semibold shadow-sm'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Enhanced (After)
                </button>
                <button
                  type="button"
                  onClick={() => onToggleShowOriginal(true)}
                  className={`px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                    showOriginalGlobal
                      ? 'bg-amber-400 text-slate-950 font-semibold shadow-sm'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Original (Before)
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Filter buttons (Functional Segmented Control) */}
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-900 border border-slate-800 rounded-lg text-xs">
          <button
            type="button"
            onClick={() => {
              setFilter('all');
              setPage(1);
            }}
            className={`px-3 py-1.5 rounded-md font-medium transition-colors cursor-pointer ${
              filter === 'all'
                ? 'bg-slate-800 text-slate-100 shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            All ({photos.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setFilter('queued');
              setPage(1);
            }}
            className={`px-3 py-1.5 rounded-md font-medium transition-colors cursor-pointer ${
              filter === 'queued'
                ? 'bg-slate-800 text-slate-100 shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Queued ({photos.filter((p) => p.status === 'queued' || p.status === 'processing').length})
          </button>
          <button
            type="button"
            onClick={() => {
              setFilter('completed');
              setPage(1);
            }}
            className={`px-3 py-1.5 rounded-md font-medium transition-colors cursor-pointer ${
              filter === 'completed'
                ? 'bg-slate-800 text-slate-100 shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Enhanced ({completedTotal})
          </button>
          {failedTotal > 0 && (
            <button
              type="button"
              onClick={() => {
                setFilter('failed');
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-md font-medium transition-colors cursor-pointer ${
                filter === 'failed'
                  ? 'bg-rose-950 text-rose-200 shadow-sm'
                  : 'text-rose-400 hover:text-rose-300'
              }`}
            >
              Failed ({failedTotal})
            </button>
          )}
        </div>
      </div>

      {/* Grid */}
      {paginatedPhotos.length === 0 ? (
        <div className="p-12 text-center border border-slate-800/80 rounded-xl bg-slate-900/30 text-slate-400">
          <p className="text-sm">No photos match the selected filter.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {paginatedPhotos.map((photo) => {
            const isCompleted = photo.status === 'completed';
            const isProcessing = photo.status === 'processing';
            const isFailed = photo.status === 'failed';
            const displayImage =
              showOriginalGlobal || !isCompleted || !photo.enhancedUrl
                ? photo.thumbnailUrl || photo.originalUrl
                : photo.enhancedUrl;

            return (
              <div
                key={photo.id}
                className="group relative bg-slate-900/90 border border-slate-800 rounded-xl overflow-hidden hover:border-slate-700 transition-all flex flex-col"
              >
                {/* Image Preview Container */}
                <div
                  onClick={() => onInspect(photo)}
                  className="relative aspect-[4/3] bg-slate-950 overflow-hidden cursor-pointer"
                >
                  <img
                    src={displayImage}
                    alt={photo.name}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                    referrerPolicy="no-referrer"
                    loading="lazy"
                  />

                  {/* Top Status Strip */}
                  <div className="absolute top-2 left-2 right-2 flex items-center justify-between pointer-events-none">
                    {/* Status Text */}
                    <div className="bg-slate-950/85 backdrop-blur-md px-2 py-0.5 rounded text-[11px] font-mono flex items-center gap-1.5">
                      {isCompleted && !showOriginalGlobal && (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                          <span className="text-emerald-300 font-medium">Enhanced</span>
                          {photo.processingTimeMs && (
                            <span className="text-slate-400 text-[10px]">
                              · {Math.round(photo.processingTimeMs)}ms
                            </span>
                          )}
                        </>
                      )}
                      {isCompleted && showOriginalGlobal && (
                        <>
                          <Eye className="w-3.5 h-3.5 text-amber-400" />
                          <span className="text-amber-300 font-medium">Original (Before)</span>
                        </>
                      )}
                      {isProcessing && (
                        <>
                          <div className="w-3 h-3 border-2 border-cyan-400/30 border-t-cyan-400 rounded-full animate-spin" />
                          <span className="text-cyan-300 font-medium">Processing</span>
                        </>
                      )}
                      {photo.status === 'queued' && (
                        <>
                          <Clock className="w-3 h-3 text-slate-400" />
                          <span className="text-slate-400">Queued</span>
                        </>
                      )}
                      {isFailed && (
                        <>
                          <AlertTriangle className="w-3 h-3 text-rose-400" />
                          <span className="text-rose-400">Failed</span>
                        </>
                      )}
                    </div>

                    {/* Quick remove button */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onRemove(photo.id);
                      }}
                      className="pointer-events-auto p-1.5 bg-slate-950/80 hover:bg-rose-950/90 text-slate-400 hover:text-rose-300 rounded transition-colors cursor-pointer"
                      aria-label={`Remove ${photo.name} from batch`}
                      title="Remove from batch"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Hover action overlay */}
                  <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-[2px] opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2 p-3">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onInspect(photo);
                      }}
                      className="px-3 py-1.5 bg-slate-800/90 hover:bg-slate-700 text-slate-100 text-xs font-medium rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer shadow-lg"
                    >
                      <Eye className="w-3.5 h-3.5 text-cyan-400" />
                      <span>Compare Split</span>
                    </button>

                    {isCompleted && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDownloadSingle(photo);
                        }}
                        className="p-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg transition-colors cursor-pointer shadow-lg"
                        title="Download Enhanced Image"
                      >
                        <Download className="w-4 h-4" />
                      </button>
                    )}

                    {(isCompleted || isFailed) && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onRequeue(photo.id);
                        }}
                        className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg transition-colors cursor-pointer shadow-lg"
                        title={isFailed ? 'Retry photo' : 'Re-run with current settings'}
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Card Details & Metadata */}
                <div className="p-3 flex-1 flex flex-col justify-between">
                  <div className="truncate text-xs font-medium text-slate-200 mb-1" title={photo.name}>
                    {photo.name}
                  </div>
                  {isFailed && photo.error && (
                    <p className="text-[11px] text-rose-400 truncate mb-1" title={photo.error}>
                      {photo.error}
                    </p>
                  )}

                  {/* Clean unboxed metadata with dot separators + touch-friendly actions */}
                  <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 font-mono">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="shrink-0">{formatFileSize(photo.size)}</span>
                      {photo.dimensions && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="truncate">
                            {photo.dimensions.width}×{photo.dimensions.height}
                          </span>
                        </>
                      )}
                    </div>

                    {(isCompleted || isFailed) && (
                      <div className="flex items-center gap-1 shrink-0">
                        {isCompleted && (
                          <button
                            type="button"
                            onClick={() => onDownloadSingle(photo)}
                            aria-label={`Download ${photo.name}`}
                            title="Download Enhanced Image"
                            className="p-1 text-emerald-400 hover:text-emerald-300 hover:bg-slate-800 rounded transition-colors cursor-pointer"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onRequeue(photo.id)}
                          aria-label={isFailed ? `Retry ${photo.name}` : `Re-run ${photo.name}`}
                          title={isFailed ? 'Retry failed photo' : 'Re-run with current settings'}
                          className={`p-1 hover:bg-slate-800 rounded transition-colors cursor-pointer ${
                            isFailed ? 'text-rose-400 hover:text-rose-300' : 'text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination Bar */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between mt-6 pt-4 border-t border-slate-800 text-xs text-slate-400">
          <div>
            Showing <span className="font-mono text-slate-200">{(currentPage - 1) * pageSize + 1}</span>-
            <span className="font-mono text-slate-200">
              {Math.min(currentPage * pageSize, filteredPhotos.length)}
            </span>{' '}
            of <span className="font-mono text-slate-200">{filteredPhotos.length}</span> photos
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={currentPage === 1}
              onClick={() => setPage(Math.max(1, currentPage - 1))}
              className="px-3 py-1.5 bg-slate-900 border border-slate-800 hover:border-slate-700 disabled:opacity-40 rounded-md transition-colors cursor-pointer"
            >
              Previous
            </button>
            <span className="px-2 font-mono text-slate-300">
              {currentPage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={currentPage === totalPages}
              onClick={() => setPage(Math.min(totalPages, currentPage + 1))}
              className="px-3 py-1.5 bg-slate-900 border border-slate-800 hover:border-slate-700 disabled:opacity-40 rounded-md transition-colors cursor-pointer"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
