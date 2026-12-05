import { useState } from 'react';
import * as Popover from '@radix-ui/react-popover';
import {
  MousePointer2,
  Hand,
  Pen,
  Highlighter,
  Eraser,
  Square,
  Circle,
  Triangle,
  Minus,
  ArrowUpRight,
  Type,
  StickyNote,
  Sigma,
  LineChart,
  Image as ImageIcon,
  FileText,
  Sparkles,
  Sun,
  PanelTopClose,
  GripVertical,
  Trash2,
  ChevronDown,
} from 'lucide-react';
import { useWhiteboardStore, useUIStore } from '@/store';
import { TeachingTool, DrawingMode } from '@/types';
import { ColorPicker } from '@/components/ui/ColorPicker';
import { Tooltip } from '@/components/ui/Tooltip';
import { cn } from '@/utils/cn';

interface TeachingToolbarProps {
  onOpenEquationEditor: () => void;
  onOpenGraphPlotter: () => void;
  onOpenImageUpload: () => void;
  onOpenPDFUpload: () => void;
}

export function TeachingToolbar({
  onOpenEquationEditor,
  onOpenGraphPlotter,
  onOpenImageUpload,
  onOpenPDFUpload,
}: TeachingToolbarProps) {
  const {
    tool,
    drawingMode,
    color,
    penColor,
    highlighterColor,
    eraserMode,
    eraserSize,
    strokeWidth,
    setTool,
    setDrawingMode,
    setColor,
    setPenColor,
    setHighlighterColor,
    setEraserMode,
    setEraserSize,
    setStrokeWidth,
    clearPage,
  } = useWhiteboardStore();

  const [eraserMenuOpen, setEraserMenuOpen] = useState(false);

  const {
    toolbarPosition,
    setToolbarPosition,
    toggleSpotlight,
    spotlight,
    curtainProgress,
    setCurtainProgress,
    setLaserPointer,
  } = useUIStore();

  const cyclePosition = () => {
    const order: Array<'bottom' | 'left' | 'right'> = ['bottom', 'left', 'right'];
    const idx = order.indexOf(toolbarPosition as 'bottom' | 'left' | 'right');
    setToolbarPosition(order[(idx + 1) % order.length]);
  };

  const selectShape = (mode: DrawingMode) => {
    setTool(TeachingTool.Shape);
    setDrawingMode(mode);
  };

  const btnClass = (active: boolean) =>
    cn('toolbar-btn', active && 'active');

  const isHorizontal = toolbarPosition === 'bottom';

  return (
    <div
      className={cn(
        'teaching-toolbar',
        toolbarPosition === 'right' && 'position-right',
        toolbarPosition === 'bottom' && 'position-bottom'
      )}
    >
      {/* Drag / Reposition Handle */}
      <Tooltip content="Move toolbar (Left / Right / Bottom)" side={isHorizontal ? 'top' : 'right'}>
        <button
          type="button"
          onClick={cyclePosition}
          className="flex items-center justify-center p-1 text-slate-400 hover:text-slate-600"
          aria-label="Reposition toolbar"
        >
          <GripVertical className={cn('h-4 w-4', isHorizontal && 'rotate-90')} />
        </button>
      </Tooltip>

      <Tooltip content="Select (V)" side={isHorizontal ? 'top' : 'right'}>
        <button type="button" onClick={() => setTool(TeachingTool.Select)} className={btnClass(tool === TeachingTool.Select)}>
          <MousePointer2 className="h-4 w-4" />
        </button>
      </Tooltip>

      <Tooltip content="Pan Canvas (Space)" side={isHorizontal ? 'top' : 'right'}>
        <button type="button" onClick={() => setTool(TeachingTool.Pan)} className={btnClass(tool === TeachingTool.Pan)}>
          <Hand className="h-4 w-4" />
        </button>
      </Tooltip>

      <div className={cn('bg-slate-200', isHorizontal ? 'mx-1 h-6 w-px' : 'my-1 h-px w-7 mx-auto')} />

      <Tooltip content="Pen (P)" side={isHorizontal ? 'top' : 'right'}>
        <button type="button" onClick={() => setTool(TeachingTool.Pen)} className={btnClass(tool === TeachingTool.Pen)}>
          <div className="relative flex items-center justify-center">
            <Pen className="h-4 w-4" />
            <span
              className="absolute -bottom-1 left-0 right-0 h-0.5 rounded-full"
              style={{ backgroundColor: penColor }}
            />
          </div>
        </button>
      </Tooltip>

      <Tooltip content="Highlighter (H)" side={isHorizontal ? 'top' : 'right'}>
        <button type="button" onClick={() => setTool(TeachingTool.Highlighter)} className={btnClass(tool === TeachingTool.Highlighter)}>
          <div className="relative flex items-center justify-center">
            <Highlighter className="h-4 w-4" />
            <span
              className="absolute -bottom-1 left-0 right-0 h-1 rounded-full opacity-75"
              style={{ backgroundColor: highlighterColor }}
            />
          </div>
        </button>
      </Tooltip>

      <Popover.Root open={eraserMenuOpen} onOpenChange={setEraserMenuOpen}>
        <Tooltip content="Eraser (E) — click again for options" side={isHorizontal ? 'top' : 'right'}>
          <Popover.Trigger asChild>
            <button
              type="button"
              onClick={() => {
                if (tool === TeachingTool.Eraser) {
                  setEraserMenuOpen((o) => !o);
                } else {
                  setTool(TeachingTool.Eraser);
                }
              }}
              className={btnClass(tool === TeachingTool.Eraser)}
            >
              <div className="relative flex items-center justify-center">
                <Eraser className="h-4 w-4" />
                <ChevronDown className="absolute -bottom-1 -right-1.5 h-2.5 w-2.5 text-slate-500" />
              </div>
            </button>
          </Popover.Trigger>
        </Tooltip>
        <Popover.Portal>
          <Popover.Content
            side={isHorizontal ? 'top' : 'right'}
            sideOffset={8}
            className="z-[200] w-52 rounded-xl border border-slate-200 bg-white p-3 shadow-dropdown"
          >
            <p className="mb-2 text-xs font-semibold text-slate-700">Eraser Mode</p>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setTool(TeachingTool.Eraser);
                  setEraserMode('object');
                }}
                className={cn(
                  'rounded-lg border px-2 py-1.5 text-xs font-medium transition-colors',
                  eraserMode === 'object'
                    ? 'border-primary bg-teal-50 text-primary-800'
                    : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                )}
              >
                Whole Stroke
              </button>
              <button
                type="button"
                onClick={() => {
                  setTool(TeachingTool.Eraser);
                  setEraserMode('partial');
                }}
                className={cn(
                  'rounded-lg border px-2 py-1.5 text-xs font-medium transition-colors',
                  eraserMode === 'partial'
                    ? 'border-primary bg-teal-50 text-primary-800'
                    : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                )}
              >
                Partial Brush
              </button>
            </div>

            <p className="mt-3 mb-1.5 text-xs font-semibold text-slate-700">Eraser Size</p>
            <div className="flex items-center gap-1.5">
              {[
                { label: 'Small', size: 10 },
                { label: 'Medium', size: 18 },
                { label: 'Large', size: 32 },
              ].map((opt) => (
                <button
                  key={opt.label}
                  type="button"
                  onClick={() => setEraserSize(opt.size)}
                  className={cn(
                    'flex-1 rounded-md border py-1 text-[11px] font-medium',
                    eraserSize === opt.size
                      ? 'border-primary bg-teal-50 text-primary-800'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                clearPage();
                setEraserMenuOpen(false);
              }}
              className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-lg border border-red-200 bg-red-50 py-1.5 text-xs font-medium text-red-700 hover:bg-red-100"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear Page
            </button>
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>

      <div className={cn('bg-slate-200', isHorizontal ? 'mx-1 h-6 w-px' : 'my-1 h-px w-7 mx-auto')} />

      <Tooltip content="Rectangle" side={isHorizontal ? 'top' : 'right'}>
        <button
          type="button"
          onClick={() => selectShape(DrawingMode.Rectangle)}
          className={btnClass(tool === TeachingTool.Shape && drawingMode === DrawingMode.Rectangle)}
        >
          <Square className="h-4 w-4" />
        </button>
      </Tooltip>

      <Tooltip content="Circle / Ellipse" side={isHorizontal ? 'top' : 'right'}>
        <button
          type="button"
          onClick={() => selectShape(DrawingMode.Ellipse)}
          className={btnClass(tool === TeachingTool.Shape && drawingMode === DrawingMode.Ellipse)}
        >
          <Circle className="h-4 w-4" />
        </button>
      </Tooltip>

      <Tooltip content="Triangle" side={isHorizontal ? 'top' : 'right'}>
        <button
          type="button"
          onClick={() => selectShape(DrawingMode.Triangle)}
          className={btnClass(tool === TeachingTool.Shape && drawingMode === DrawingMode.Triangle)}
        >
          <Triangle className="h-4 w-4" />
        </button>
      </Tooltip>

      <Tooltip content="Line" side={isHorizontal ? 'top' : 'right'}>
        <button
          type="button"
          onClick={() => selectShape(DrawingMode.Straight)}
          className={btnClass(tool === TeachingTool.Shape && drawingMode === DrawingMode.Straight)}
        >
          <Minus className="h-4 w-4" />
        </button>
      </Tooltip>

      <Tooltip content="Arrow" side={isHorizontal ? 'top' : 'right'}>
        <button
          type="button"
          onClick={() => selectShape(DrawingMode.Arrow)}
          className={btnClass(tool === TeachingTool.Shape && drawingMode === DrawingMode.Arrow)}
        >
          <ArrowUpRight className="h-4 w-4" />
        </button>
      </Tooltip>

      <div className={cn('bg-slate-200', isHorizontal ? 'mx-1 h-6 w-px' : 'my-1 h-px w-7 mx-auto')} />

      <Tooltip content="Text (T)" side={isHorizontal ? 'top' : 'right'}>
        <button type="button" onClick={() => setTool(TeachingTool.Text)} className={btnClass(tool === TeachingTool.Text)}>
          <Type className="h-4 w-4" />
        </button>
      </Tooltip>

      <Tooltip content="Sticky Note" side={isHorizontal ? 'top' : 'right'}>
        <button type="button" onClick={() => setTool(TeachingTool.StickyNote)} className={btnClass(tool === TeachingTool.StickyNote)}>
          <StickyNote className="h-4 w-4" />
        </button>
      </Tooltip>

      <Tooltip content="Equation Editor (KaTeX)" side={isHorizontal ? 'top' : 'right'}>
        <button type="button" onClick={onOpenEquationEditor} className={btnClass(tool === TeachingTool.Equation)}>
          <Sigma className="h-4 w-4" />
        </button>
      </Tooltip>

      <Tooltip content="Graph Plotter" side={isHorizontal ? 'top' : 'right'}>
        <button type="button" onClick={onOpenGraphPlotter} className={btnClass(tool === TeachingTool.Graph)}>
          <LineChart className="h-4 w-4" />
        </button>
      </Tooltip>

      <Tooltip content="Insert Image" side={isHorizontal ? 'top' : 'right'}>
        <button type="button" onClick={onOpenImageUpload} className="toolbar-btn">
          <ImageIcon className="h-4 w-4" />
        </button>
      </Tooltip>

      <Tooltip content="Import PDF" side={isHorizontal ? 'top' : 'right'}>
        <button type="button" onClick={onOpenPDFUpload} className="toolbar-btn">
          <FileText className="h-4 w-4" />
        </button>
      </Tooltip>

      <div className={cn('bg-slate-200', isHorizontal ? 'mx-1 h-6 w-px' : 'my-1 h-px w-7 mx-auto')} />

      <Tooltip content="Laser Pointer" side={isHorizontal ? 'top' : 'right'}>
        <button
          type="button"
          onClick={() => {
            setTool(TeachingTool.LaserPointer);
            setLaserPointer(true);
          }}
          className={btnClass(tool === TeachingTool.LaserPointer)}
        >
          <Sparkles className="h-4 w-4 text-red-500" />
        </button>
      </Tooltip>

      <Tooltip content="Spotlight" side={isHorizontal ? 'top' : 'right'}>
        <button type="button" onClick={toggleSpotlight} className={btnClass(spotlight.active)}>
          <Sun className="h-4 w-4" />
        </button>
      </Tooltip>

      <Tooltip content="Screen Curtain" side={isHorizontal ? 'top' : 'right'}>
        <button
          type="button"
          onClick={() => setCurtainProgress(curtainProgress > 0 ? 0 : 0.5)}
          className={btnClass(curtainProgress > 0)}
        >
          <PanelTopClose className="h-4 w-4" />
        </button>
      </Tooltip>

      <div className={cn('bg-slate-200', isHorizontal ? 'mx-1 h-6 w-px' : 'my-1 h-px w-7 mx-auto')} />

      {/* Color Pickers (Pen & Highlighter / Active) & Stroke Width */}
      <div className={cn('flex items-center gap-1.5 px-1', isHorizontal ? 'flex-row' : 'flex-col')}>
        <ColorPicker
          color={tool === TeachingTool.Highlighter ? highlighterColor : tool === TeachingTool.Pen ? penColor : color}
          onChange={(c) => {
            if (tool === TeachingTool.Highlighter) setHighlighterColor(c);
            else if (tool === TeachingTool.Pen) setPenColor(c);
            else setColor(c);
          }}
          label={tool === TeachingTool.Highlighter ? 'Highlighter Color' : 'Pen / Shape Color'}
          side={isHorizontal ? 'top' : 'right'}
        />
        <div className="flex items-center gap-1">
          {[2, 4, 8].map((w) => (
            <button
              key={w}
              type="button"
              onClick={() => setStrokeWidth(w)}
              title={`Stroke ${w}px`}
              className={cn(
                'flex h-5 w-5 items-center justify-center rounded-full',
                strokeWidth === w ? 'bg-teal-100 ring-1 ring-primary' : 'hover:bg-slate-100'
              )}
            >
              <span
                className="rounded-full bg-slate-800"
                style={{ width: Math.min(11, w + 2), height: Math.min(11, w + 2) }}
              />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

