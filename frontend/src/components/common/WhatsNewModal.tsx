import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Sparkles,
  Palette,
  Eraser,
  Video,
  ClipboardPaste,
  Users,
  PanelBottom,
  ArrowRight,
} from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';

const WHATS_NEW_VERSION = 'rekha-whats-new-v1.1.0';

const NEW_FEATURES = [
  {
    icon: PanelBottom,
    title: 'Horizontal Toolbar',
    detail: 'Clean bottom horizontal toolbar by default with stroke sizes and quick repositioning.',
  },
  {
    icon: Video,
    title: 'Fixed Lesson Video + Audio Recording',
    detail: 'Canvas background and all layers now composite properly into WebM video with mic audio.',
  },
  {
    icon: Palette,
    title: 'Pen & Highlighter Colors Everywhere',
    detail: 'Independent Pen & Highlighter colors in both Canvas Mode and Present Mode.',
  },
  {
    icon: Eraser,
    title: 'Whole-Stroke & Partial Eraser Modes',
    detail: 'Switch between erasing whole strokes or partial brush segments, plus Clear Page.',
  },
  {
    icon: ClipboardPaste,
    title: 'Paste & Drop Images',
    detail: 'Press Ctrl+V / Cmd+V or drag and drop images directly onto the whiteboard.',
  },
  {
    icon: Users,
    title: 'Live Attendance, Watching Count, Chat & Student Voice',
    detail: 'See live watching count, export attendance CSV, chat two-way, and hear watching students.',
  },
];

export function WhatsNewModal() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const seen = localStorage.getItem(WHATS_NEW_VERSION);
    if (!seen) {
      const timer = setTimeout(() => setOpen(true), 600);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, []);

  const handleClose = (nextOpen: boolean) => {
    setOpen(nextOpen);
    if (!nextOpen) {
      localStorage.setItem(WHATS_NEW_VERSION, '1');
    }
  };

  return (
    <Modal
      open={open}
      onOpenChange={handleClose}
      title="What's New in Rekha v1.1.0"
      description="Here are the latest improvements to your teaching canvas and live classrooms."
    >
      <div className="space-y-2.5 max-h-[55vh] overflow-y-auto pr-1">
        {NEW_FEATURES.map((f) => {
          const Icon = f.icon;
          return (
            <div
              key={f.title}
              className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-2.5"
            >
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-teal-700 border border-teal-100">
                <Icon className="h-4 w-4" />
              </div>
              <div>
                <h4 className="text-xs font-semibold text-slate-900">{f.title}</h4>
                <p className="mt-0.5 text-[11px] text-slate-600 leading-relaxed">{f.detail}</p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-4 flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
        <Link
          to="/updates"
          onClick={() => handleClose(false)}
          className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 hover:underline"
        >
          <Sparkles className="h-3.5 w-3.5" />
          View full version history
          <ArrowRight className="h-3 w-3" />
        </Link>
        <Button size="sm" onClick={() => handleClose(false)}>
          Got it
        </Button>
      </div>
    </Modal>
  );
}
