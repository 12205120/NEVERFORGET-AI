import {
  Link2,
  Maximize2,
  Plus,
  RotateCcw,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { Button, IconButton, Tooltip } from '@/components/ui';

export interface GraphToolbarProps {
  onZoomIn: () => void;
  onZoomOut: () => void;
  onFitView: () => void;
  onResetView: () => void;
  onAddNode: () => void;
  onAddEdge: () => void;
}

export function GraphToolbar({
  onZoomIn,
  onZoomOut,
  onFitView,
  onResetView,
  onAddNode,
  onAddEdge,
}: GraphToolbarProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle bg-bg-surface px-3.5 py-2.5 sm:px-4">
      <div className="flex flex-wrap items-center gap-1.5">
        <Button
          variant="primary"
          size="sm"
          leftIcon={<Plus className="h-3.5 w-3.5" />}
          onClick={onAddNode}
        >
          Add Node
        </Button>
        <Button
          variant="secondary"
          size="sm"
          leftIcon={<Link2 className="h-3.5 w-3.5" />}
          onClick={onAddEdge}
        >
          Add Relationship
        </Button>
      </div>

      <div className="flex items-center gap-0.5 rounded-[var(--nf-radius-sm)] border border-border-subtle bg-bg-canvas p-0.5">
        <Tooltip content="Zoom out" side="bottom">
          <IconButton label="Zoom out" variant="ghost" size="sm" onClick={onZoomOut}>
            <ZoomOut className="h-3.5 w-3.5" />
          </IconButton>
        </Tooltip>
        <Tooltip content="Zoom in" side="bottom">
          <IconButton label="Zoom in" variant="ghost" size="sm" onClick={onZoomIn}>
            <ZoomIn className="h-3.5 w-3.5" />
          </IconButton>
        </Tooltip>
        <Tooltip content="Fit graph to view" side="bottom">
          <IconButton
            label="Fit graph to view"
            variant="ghost"
            size="sm"
            onClick={onFitView}
          >
            <Maximize2 className="h-3.5 w-3.5" />
          </IconButton>
        </Tooltip>
        <Tooltip content="Reset graph layout & view" side="bottom">
          <IconButton
            label="Reset graph view"
            variant="ghost"
            size="sm"
            onClick={onResetView}
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </IconButton>
        </Tooltip>
      </div>
    </div>
  );
}
