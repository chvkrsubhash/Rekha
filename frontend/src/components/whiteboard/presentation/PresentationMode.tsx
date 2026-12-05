import { useEffect, useState } from 'react';
import * as Popover from '@radix-ui/react-popover';
import {
  ChevronLeft,
  ChevronRight,
  Pen,
  Highlighter,
  Eraser,
  Sparkles,
  Sun,
  PanelTopClose,
  Timer,
  X,
  Trash2,
} from 'lucide-react';
import { useWhiteboardStore, useUIStore } from '@/store';
import { TeachingTool } from '@/types';
import { ColorPicker } from '@/components/ui/ColorPicker';
import { cn } from '@/utils/cn';

export function PresentationMode() {
  const {
    pages,
    currentPageId,
    setCurrentPage,
    tool,
    setTool,
    penColor,
    highlighterColor,
    setPenColor,
    setHighlighterColor,
    eraserMode,
    eraserSize,
    setEraserMode,
    setEraserSize,
    strokeWidth,
    setStrokeWidth,
    clearPage,
  } = useWhiteboardStore();
  const {
    presentationMode,
    setPresentationMode,
    spotlight,
    toggleSpotlight,
    curtainProgress,
    setCurtainProgress,
    setLaserPointer,
  } = useUIStore();

  const [timerSeconds, setTimerSeconds] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);

  const currentIdx = pages.findIndex((p) => p.id === currentPageId);

  useEffect(() => {
    if (!presentationMode) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPresentationMode(false);
      if (e.key === 'ArrowRight' && currentIdx < pages.length - 1) {
        setCurrentPage(pages[currentIdx + 1].id);
      }
      if (e.key === 'ArrowLeft' && currentIdx > 0) {
        setCurrentPage(pages[currentIdx - 1].id);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [presentationMode, currentIdx, pages, setCurrentPage, setPresentationMode]);

  useEffect(() => {
    if (!timerRunning) return;
    const id = setInterval(() => setTimerSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [timerRunning]);

  if (!presentationMode) return null;

  const formatTime = (secs: number) => {
    const m = String(Math.floor(secs / 60)).padStart(2, '0');
    const s = String(secs % 60).padStart(2, '0');
    return `${m}:${s}`;
  };

  return (
    <div className="presentation-controls">
      <button
        type="button"
        disabled={currentIdx <= 0}
        onClick={() => currentIdx > 0 && setCurrentPage(pages[currentIdx - 1].id)}
        title="Previous Page"
        className="disabled:opacity-30"
      >
        <ChevronLeft className="h-4 w-4" />
      </button>
      <span className="px-2 text-xs font-medium text-slate-200">
        {currentIdx + 1} / {pages.length}
      </span>
      <button
        type="button"
        disabled={currentIdx >= pages.length - 1}
        onClick={() => currentIdx < pages.length - 1 && setCurrentPage(pages[currentIdx + 1].id)}
        title="Next Page"
        className="disabled:opacity-30"
      >
        <ChevronRight className="h-4 w-4" />
      </button>

      <div className="mx-1 h-4 w-px bg-slate-600" />

      <button
        type="button"
        onClick={() => setTool(TeachingTool.Pen)}
        className={tool === TeachingTool.Pen ? 'bg-primary' : ''}
        title="Pen"
      >
        <div className="relative flex items-center justify-center">
          <Pen className="h-4 w-4" />
          <span
            className="absolute -bottom-1 left-0 right-0 h-0.5 rounded-full"
            style={{ backgroundColor: penColor }}
          />
        </div>
      </button>
      <button
        type="button"
        onClick={() => setTool(TeachingTool.Highlighter)}
        className={tool === TeachingTool.Highlighter ? 'bg-primary' : ''}
        title="Highlighter"
      >
        <div className="relative flex items-center justify-center">
          <Highlighter className="h-4 w-4" />
          <span
            className="absolute -bottom-1 left-0 right-0 h-1 rounded-full opacity-80"
            style={{ backgroundColor: highlighterColor }}
          />
        </div>
      </button>

      {/* Pen & Highlighter Color Pickers + Stroke Size */}
      <div className="flex items-center gap-1 px-1">
        <ColorPicker
          color={tool === TeachingTool.Highlighter ? highlighterColor : penColor}
          onChange={(c) => {
            if (tool === TeachingTool.Highlighter) setHighlighterColor(c);
            else setPenColor(c);
          }}
          label={tool === TeachingTool.Highlighter ? 'Highlighter Color' : 'Pen Color'}
          side="top"
        />
        {[2, 4, 8].map((w) => (
          <button
            key={w}
            type="button"
            onClick={() => setStrokeWidth(w)}
            title={`Stroke ${w}px`}
            className={cn(
              '!p-1.5',
              strokeWidth === w ? '!bg-white/25 ring-1 ring-white/60' : ''
            )}
          >
            <span
              className="block rounded-full bg-white"
              style={{ width: Math.min(10, w + 2), height: Math.min(10, w + 2) }}
            />
          </button>
        ))}
      </div>

      <Popover.Root>
        <Popover.Trigger asChild>
          <button
            type="button"
            onClick={() => setTool(TeachingTool.Eraser)}
            className={tool === TeachingTool.Eraser ? 'bg-primary' : ''}
            title="Eraser (click for options)"
          >
            <Eraser className="h-4 w-4" />
          </button>
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Content
            side="top"
            sideOffset={10}
            className="z-[250] w-52 rounded-xl border border-slate-200 bg-white p-3 text-slate-900 shadow-dropdown"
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
                  'rounded-lg border px-2 py-1.5 text-xs font-medium',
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
                  'rounded-lg border px-2 py-1.5 text-xs font-medium',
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
                { label: 'S', size: 10 },
                { label: 'M', size: 18 },
                { label: 'L', size: 32 },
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
              onClick={() => clearPage()}
              className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-lg border border-red-200 bg-red-50 py-1.5 text-xs font-medium text-red-700 hover:bg-red-100"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear Page
            </button>
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
      <button
        type="button"
        onClick={() => {
          setTool(TeachingTool.LaserPointer);
          setLaserPointer(true);
        }}
        className={tool === TeachingTool.LaserPointer ? 'bg-primary' : ''}
        title="Laser Pointer"
      >
        <Sparkles className="h-4 w-4 text-red-400" />
      </button>
      <button
        type="button"
        onClick={toggleSpotlight}
        className={spotlight.active ? 'bg-primary' : ''}
        title="Spotlight"
      >
        <Sun className="h-4 w-4" />
      </button>
      <button
        type="button"
        onClick={() => setCurtainProgress(curtainProgress > 0 ? 0 : 0.5)}
        className={curtainProgress > 0 ? 'bg-primary' : ''}
        title="Screen Curtain"
      >
        <PanelTopClose className="h-4 w-4" />
      </button>

      <div className="mx-1 h-4 w-px bg-slate-600" />

      <button
        type="button"
        onClick={() => setTimerRunning((r) => !r)}
        title="Toggle Class Timer"
        className="flex items-center gap-1 px-2 rounded-full"
      >
        <Timer className="h-3.5 w-3.5" />
        <span className="font-mono text-xs">{formatTime(timerSeconds)}</span>
      </button>

      <button
        type="button"
        onClick={() => setPresentationMode(false)}
        title="Exit Presentation (Esc)"
        className="ml-1 bg-red-600/80 hover:bg-red-600"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}

