import React, { useEffect, useState } from 'react';
import {
  Archive,
  ArrowUpDown,
  Check,
  Download,
  FileText,
  History,
  Pencil,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { BatchHistoryEntry } from '../types';

type HistorySortOption = 'newest' | 'oldest' | 'largest';

interface BatchHistorySidebarProps {
  isOpen: boolean;
  onClose: () => void;
  entries: BatchHistoryEntry[];
  isLoading: boolean;
  errorMessage: string | null;
  downloadingId: string | null;
  onDownloadEntry: (entry: BatchHistoryEntry) => void;
  onDeleteEntry: (id: string) => void;
  onUpdateNotes: (id: string, notes: string) => void;
  onClearAll: () => void;
}

export const BatchHistorySidebar: React.FC<BatchHistorySidebarProps> = ({
  isOpen,
  onClose,
  entries,
  isLoading,
  errorMessage,
  downloadingId,
  onDownloadEntry,
  onDeleteEntry,
  onUpdateNotes,
  onClearAll,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<HistorySortOption>('newest');
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState('');

  useEffect(() => {
    if (!isOpen) {
      setConfirmClearAll(false);
      setEditingNoteId(null);
      return;
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (editingNoteId) {
          setEditingNoteId(null);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [editingNoteId, isOpen, onClose]);

  if (!isOpen) return null;

  const formatBytes = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const formatTimestamp = (ts: number): string => {
    const date = new Date(ts);
    return date.toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  };

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredEntries = (
    normalizedQuery
      ? entries.filter(
          (entry) =>
            entry.zipFilename.toLowerCase().includes(normalizedQuery) ||
            (entry.notes || '').toLowerCase().includes(normalizedQuery) ||
            entry.title.toLowerCase().includes(normalizedQuery) ||
            entry.presetName.toLowerCase().includes(normalizedQuery) ||
            entry.sampleNames.some((n) => n.toLowerCase().includes(normalizedQuery))
        )
      : entries
  )
    .slice()
    .sort((a, b) => {
      if (sortBy === 'oldest') return a.createdAt - b.createdAt;
      if (sortBy === 'largest') return b.zipSize - a.zipSize || b.createdAt - a.createdAt;
      return b.createdAt - a.createdAt;
    });

  const totalStoredBytes = entries.reduce((sum, item) => sum + item.zipSize, 0);

  const startEditingNote = (entry: BatchHistoryEntry) => {
    setEditingNoteId(entry.id);
    setNoteDraft(entry.notes || '');
  };

  const saveNote = (id: string) => {
    onUpdateNotes(id, noteDraft);
    setEditingNoteId(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm transition-opacity"
        aria-hidden="true"
      />

      {/* Slide-over Sidebar */}
      <aside
        aria-label="Batch History"
        className="relative z-10 w-full max-w-md bg-slate-900 border-l border-slate-800 h-full flex flex-col text-slate-200 shadow-2xl"
      >
        {/* Sidebar Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-slate-800 bg-slate-950/60 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400 shrink-0">
              <History className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-semibold text-slate-100 truncate">
                Batch History
              </h2>
              <p className="text-xs text-slate-400 truncate">
                Saved locally for instant ZIP re-download
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Batch History"
            className="p-2 hover:bg-slate-800 text-slate-400 hover:text-slate-100 rounded-lg transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Search & Sort Controls */}
        {entries.length > 0 && (
          <div className="px-5 py-3 border-b border-slate-800/80 bg-slate-900 shrink-0 flex items-center gap-2">
            <div className="relative flex-1 min-w-0">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search filename or notes..."
                aria-label="Search batch history by filename or batch notes"
                className="w-full bg-slate-950 border border-slate-800 focus:border-cyan-500 rounded-lg pl-9 pr-8 py-2 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-200 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="relative shrink-0">
              <ArrowUpDown className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as HistorySortOption)}
                aria-label="Sort batch history entries"
                className="bg-slate-950 border border-slate-800 focus:border-cyan-500 rounded-lg pl-8 pr-2.5 py-2 text-xs text-slate-200 focus:outline-none cursor-pointer"
              >
                <option value="newest">Newest First</option>
                <option value="oldest">Oldest First</option>
                <option value="largest">Largest File Size</option>
              </select>
            </div>
          </div>
        )}

        {/* Body Content */}
        <div className="flex-1 overflow-y-auto">
          {errorMessage && (
            <div className="m-4 px-4 py-3 rounded-lg bg-rose-950/60 border border-rose-800/80 text-xs text-rose-200">
              {errorMessage}
            </div>
          )}

          {isLoading ? (
            <div className="divide-y divide-slate-800/70">
              {[1, 2, 3].map((idx) => (
                <div key={idx} className="px-5 py-4 space-y-2.5 animate-pulse">
                  <div className="h-3.5 w-2/3 bg-slate-800 rounded" />
                  <div className="h-3 w-1/2 bg-slate-800/70 rounded" />
                  <div className="h-8 w-full bg-slate-800/50 rounded-lg" />
                </div>
              ))}
            </div>
          ) : entries.length === 0 ? (
            <div className="px-6 py-16 text-center flex flex-col items-center">
              <div className="w-12 h-12 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-center text-slate-500 mb-4">
                <Archive className="w-5 h-5" />
              </div>
              <h3 className="text-sm font-semibold text-slate-200 mb-1.5">
                No Saved Batches Yet
              </h3>
              <p className="text-xs text-slate-400 leading-relaxed max-w-xs">
                When a batch finishes or you export a ZIP archive, it is automatically saved locally on your device so you can re-download it later without re-processing.
              </p>
            </div>
          ) : filteredEntries.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <p className="text-xs text-slate-400 mb-3">
                No saved batches match &ldquo;{searchQuery}&rdquo;.
              </p>
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="px-3 py-1.5 text-xs font-medium text-cyan-400 hover:text-cyan-300 border border-slate-800 rounded-lg cursor-pointer"
              >
                Clear Search
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-slate-800/80">
              {filteredEntries.map((entry) => {
                const isBusy = downloadingId === entry.id;
                const isEditingNote = editingNoteId === entry.id;
                return (
                  <li
                    key={entry.id}
                    className="px-5 py-4 hover:bg-slate-950/40 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <h3
                          className="text-xs font-semibold text-slate-100 truncate"
                          title={entry.title}
                        >
                          {entry.title}
                        </h3>
                        <p
                          className="mt-0.5 text-[11px] font-mono tabular-nums text-cyan-400/90 truncate"
                          title={entry.zipFilename}
                        >
                          {entry.zipFilename}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-400 font-mono tabular-nums">
                          <span>{formatTimestamp(entry.createdAt)}</span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {entry.photoCount} photo{entry.photoCount === 1 ? '' : 's'}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{formatBytes(entry.zipSize)}</span>
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-500">
                          <span>{entry.presetName}</span>
                          <span aria-hidden="true">·</span>
                          <span>{entry.qualityLabel}</span>
                          <span aria-hidden="true">·</span>
                          <span>{entry.formatLabel}</span>
                        </div>
                        {entry.sampleNames.length > 0 && (
                          <p className="mt-1.5 text-[11px] text-slate-500 truncate">
                            {entry.sampleNames.join(', ')}
                            {entry.photoCount > entry.sampleNames.length
                              ? `, +${entry.photoCount - entry.sampleNames.length} more`
                              : ''}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => startEditingNote(entry)}
                          aria-label={`Edit batch notes for ${entry.title}`}
                          title={entry.notes ? 'Edit batch note' : 'Add batch note'}
                          className="p-2 text-slate-500 hover:text-cyan-400 hover:bg-slate-800/80 rounded-lg transition-colors cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (editingNoteId === entry.id) {
                              setEditingNoteId(null);
                            }
                            onDeleteEntry(entry.id);
                          }}
                          aria-label={`Delete ${entry.title}`}
                          title="Remove from Batch History"
                          className="p-2 text-slate-500 hover:text-rose-400 hover:bg-slate-800/80 rounded-lg transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Batch Notes Display / Inline Editor */}
                    {isEditingNote ? (
                      <div className="mt-2.5 flex items-center gap-1.5">
                        <input
                          type="text"
                          value={noteDraft}
                          onChange={(e) => setNoteDraft(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') saveNote(entry.id);
                            if (e.key === 'Escape') setEditingNoteId(null);
                          }}
                          placeholder="Add client name, shoot notes, etc..."
                          autoFocus
                          className="flex-1 min-w-0 bg-slate-950 border border-cyan-500/60 rounded-lg px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => saveNote(entry.id)}
                          className="px-2.5 py-1.5 text-xs font-medium bg-cyan-500 hover:bg-cyan-400 text-slate-950 rounded-lg flex items-center gap-1 transition-colors cursor-pointer shrink-0"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Save</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingNoteId(null)}
                          className="p-1.5 text-slate-400 hover:text-slate-200 rounded-lg cursor-pointer shrink-0"
                          aria-label="Cancel note edit"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : entry.notes ? (
                      <button
                        type="button"
                        onClick={() => startEditingNote(entry)}
                        className="mt-2 w-full text-left px-2.5 py-1.5 rounded-lg bg-slate-950/70 border border-slate-800/80 hover:border-slate-700 text-[11px] text-slate-300 flex items-start gap-1.5 transition-colors cursor-pointer"
                      >
                        <FileText className="w-3 h-3 text-cyan-400 shrink-0 mt-0.5" />
                        <span className="break-words">{entry.notes}</span>
                      </button>
                    ) : null}

                    <div className="mt-3">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => onDownloadEntry(entry)}
                        className="w-full py-2 px-4 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 disabled:text-slate-400 rounded-lg flex items-center justify-center gap-2 transition-colors cursor-pointer"
                      >
                        {isBusy ? (
                          <>
                            <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                            <span>Preparing ZIP...</span>
                          </>
                        ) : (
                          <>
                            <Download className="w-3.5 h-3.5" />
                            <span>Download ZIP</span>
                          </>
                        )}
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Sidebar Footer */}
        {entries.length > 0 && (
          <div className="px-5 py-3.5 border-t border-slate-800 bg-slate-950/60 flex items-center justify-between gap-3 shrink-0">
            <div className="text-xs text-slate-400 font-mono tabular-nums">
              <span>{entries.length} saved</span>
              <span aria-hidden="true" className="mx-1.5">
                ·
              </span>
              <span>{formatBytes(totalStoredBytes)}</span>
            </div>

            {!confirmClearAll ? (
              <button
                type="button"
                onClick={() => setConfirmClearAll(true)}
                className="px-3 py-1.5 text-xs text-rose-400 hover:text-rose-300 border border-rose-950/50 hover:border-rose-900 rounded-lg transition-colors cursor-pointer"
              >
                Clear History
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmClearAll(false)}
                  className="px-2.5 py-1.5 text-xs text-slate-400 hover:text-slate-200 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmClearAll(false);
                    onClearAll();
                  }}
                  className="px-3 py-1.5 text-xs font-semibold bg-rose-600 hover:bg-rose-500 text-white rounded-lg transition-colors cursor-pointer"
                >
                  Confirm Clear
                </button>
              </div>
            )}
          </div>
        )}
      </aside>
    </div>
  );
};
