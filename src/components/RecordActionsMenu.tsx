import { Archive, ArchiveRestore, Eye, MoreVertical } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { IntelligenceRecord } from '../types/intelligence';

interface RecordActionsMenuProps {
  record: IntelligenceRecord;
  onView: (record: IntelligenceRecord) => void;
  onRequestArchive: (record: IntelligenceRecord) => void;
  onRequestRestore: (record: IntelligenceRecord) => void;
}

export function RecordActionsMenu({
  record,
  onView,
  onRequestArchive,
  onRequestRestore,
}: RecordActionsMenuProps) {
  const [open, setOpen] = useState(false);
  const [menuPos, setMenuPos] = useState<{ top: number; left: number }>({ top: 0, left: 0 });
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const canArchive = Boolean(record.qualityReport.trim()) && record.hasRawRecord;
  const isArchived = record.recordStatus === 'Archived';

  useEffect(() => {
    if (!open) return;

    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        menuRef.current &&
        !menuRef.current.contains(target) &&
        buttonRef.current &&
        !buttonRef.current.contains(target)
      ) {
        setOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };

    const handleScrollOrResize = () => setOpen(false);

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('scroll', handleScrollOrResize, true);
    window.addEventListener('resize', handleScrollOrResize);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('scroll', handleScrollOrResize, true);
      window.removeEventListener('resize', handleScrollOrResize);
    };
  }, [open]);

  const handleToggle = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (!open && buttonRef.current) {
      const rect = buttonRef.current.getBoundingClientRect();
      const menuWidth = 224;
      const estimatedHeight = 112;
      const openUpward = rect.bottom + estimatedHeight > window.innerHeight - 16;
      const left = Math.max(12, Math.min(rect.right - menuWidth, window.innerWidth - menuWidth - 12));
      const top = openUpward ? Math.max(12, rect.top - estimatedHeight) : rect.bottom + 4;
      setMenuPos({ top, left });
    }
    setOpen((prev) => !prev);
  };

  return (
    <div
      className="relative inline-flex items-center justify-end"
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => e.stopPropagation()}
    >
      <button
        ref={buttonRef}
        type="button"
        onClick={handleToggle}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Actions for ${record.intelligenceId}`}
        className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-blue-600"
      >
        <MoreVertical className="h-4 w-4" aria-hidden="true" />
      </button>

      {open && (
        <div
          ref={menuRef}
          role="menu"
          aria-label={`Record actions for ${record.intelligenceId}`}
          style={{ top: `${menuPos.top}px`, left: `${menuPos.left}px` }}
          className="fixed z-50 w-56 rounded-md border border-slate-200 bg-white py-1 shadow-lg"
        >
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              onView(record);
            }}
            className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900"
          >
            <Eye className="h-3.5 w-3.5 text-slate-500 shrink-0" aria-hidden="true" />
            <span>View Intelligence</span>
          </button>

          {isArchived ? (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                onRequestRestore(record);
              }}
              className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs font-medium text-blue-700 hover:bg-blue-50"
            >
              <ArchiveRestore className="h-3.5 w-3.5 text-blue-600 shrink-0" aria-hidden="true" />
              <span>Restore Record</span>
            </button>
          ) : (
            <button
              type="button"
              role="menuitem"
              disabled={!canArchive}
              onClick={() => {
                if (!canArchive) return;
                setOpen(false);
                onRequestArchive(record);
              }}
              title={
                canArchive
                  ? 'Archive this intelligence record'
                  : 'Only records with completed AI quality review can be archived'
              }
              className={`flex w-full flex-col items-start px-3.5 py-2 text-left text-xs ${
                canArchive
                  ? 'font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900'
                  : 'cursor-not-allowed text-slate-400'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Archive className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Archive Record</span>
              </span>
              {!canArchive && (
                <span className="mt-0.5 pl-6 text-[11px] leading-tight text-slate-400">
                  Requires completed AI quality review
                </span>
              )}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
