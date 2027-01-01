import { useMemo, useState } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { ALL_NAV_ITEMS } from '@/lib/navigation';
import { cn } from '@/lib/cn';
import { Modal } from '@/components/ui/Modal';

export interface SearchModalProps {
  open: boolean;
  onClose: () => void;
}

export function SearchModal({ open, onClose }: SearchModalProps) {
  const [query, setQuery] = useState('');
  const navigate = useNavigate();

  const results = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) return ALL_NAV_ITEMS;
    return ALL_NAV_ITEMS.filter(
      (item) =>
        item.label.toLowerCase().includes(trimmed) ||
        item.section.toLowerCase().includes(trimmed) ||
        item.description.toLowerCase().includes(trimmed),
    );
  }, [query]);

  const handleSelect = (path: string) => {
    navigate(path);
    setQuery('');
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} hideHeader size="md" className="p-0">
      <div className="-mx-5 -my-4">
        <div className="flex items-center gap-2.5 border-b border-border-subtle px-4 py-3">
          <Search className="h-4 w-4 shrink-0 text-accent-violet" aria-hidden="true" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to workspace module or foundation…"
            className="w-full bg-transparent text-[13.5px] text-text-primary placeholder:text-text-muted focus:outline-none"
          />
          <kbd className="rounded-[4px] border border-border-subtle bg-bg-elevated px-1.5 py-[2px] font-mono text-[10px] text-text-muted">
            ESC
          </kbd>
        </div>

        <div className="max-h-[360px] overflow-y-auto p-2">
          {results.length > 0 ? (
            <ul role="listbox" aria-label="Workspace modules">
              {results.map((item) => {
                const Icon = item.icon;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => handleSelect(item.path)}
                      className={cn(
                        'group flex w-full cursor-pointer items-center gap-3 rounded-[var(--nf-radius-sm)] px-3 py-2.5 text-left',
                        'transition-colors hover:bg-bg-elevated',
                      )}
                    >
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--nf-radius-sm)] border border-border-subtle bg-bg-canvas text-text-muted transition-colors group-hover:border-accent-violet-border group-hover:text-accent-violet">
                        <Icon className="h-4 w-4" strokeWidth={1.75} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="truncate text-[13px] font-medium text-text-primary">
                            {item.label}
                          </span>
                          <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-text-muted">
                            {item.section}
                          </span>
                        </div>
                        <p className="truncate text-[11.5px] text-text-secondary">
                          {item.description}
                        </p>
                      </div>
                      <ArrowRight className="h-3.5 w-3.5 shrink-0 text-text-muted opacity-0 transition-opacity group-hover:opacity-100" />
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="px-4 py-10 text-center text-[12.5px] text-text-muted">
              No workspace modules match “{query}”.
            </div>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-border-subtle bg-bg-sidebar/55 px-4 py-2 text-[11px] text-text-muted">
          <span>Navigate across Module 1 foundation routes</span>
          <span className="font-mono">Ctrl / ⌘ + K</span>
        </div>
      </div>
    </Modal>
  );
}
