import { Link } from 'react-router-dom';
import { ArrowLeft, Sparkles, CheckCircle2 } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';

const RELEASES = [
  {
    version: 'v1.1.0',
    date: 'December 5, 2026',
    badge: 'Latest',
    title: 'Horizontal Toolbar, Recording Fix, Eraser Modes & Live Classroom Voice',
    changes: [
      'Default horizontal bottom toolbar with visible stroke widths and quick left/right/bottom repositioning.',
      'Fixed blank video recording by compositing the active page background and all Konva canvas layers at 30 FPS with audio.',
      'Independent Pen and Highlighter color pickers in both Canvas Mode and Presentation Mode.',
      'Added Whole-Stroke and Partial Brush eraser modes with Small/Medium/Large sizes and Clear Page.',
      'Added Ctrl+V / Cmd+V clipboard image paste, drag-and-drop image support, and Paste from Clipboard button.',
      'Added Live Classroom Attendance with live watching count, CSV export, two-way class chat, and WebRTC student-to-teacher voice.',
      'Added new Homepage, What\'s New popup, Version Updates page, and Terms / Privacy / Cookie policies.',
    ],
  },
  {
    version: 'v1.0.0',
    date: 'November 2026',
    badge: 'Initial Release',
    title: 'Rekha Interactive Teaching Platform',
    changes: [
      'Pressure-sensitive freehand drawing, shapes, sticky notes, text, and multi-page lessons.',
      'Presentation mode with spotlight, screen curtain, laser pointer, and class timer.',
      'KaTeX equation editor, JSXGraph plotter, and PDF / image resource insertion.',
      'Teacher & Student dashboards with classroom join codes and offline IndexedDB autosave.',
    ],
  },
];

export function UpdatesPage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-14 max-w-4xl items-center justify-between px-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2 text-sm font-semibold text-slate-700 hover:text-slate-900">
            <ArrowLeft className="h-4 w-4" />
            Back to Rekha
          </Link>
          <div className="flex items-center gap-4 text-xs font-medium text-slate-600">
            <Link to="/terms" className="hover:text-slate-900">Terms</Link>
            <Link to="/privacy" className="hover:text-slate-900">Privacy</Link>
            <Link to="/cookies" className="hover:text-slate-900">Cookies</Link>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-6">
        <div className="flex items-center gap-3 mb-8">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700 border border-teal-100">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Version Updates</h1>
            <p className="text-xs text-slate-500">Release notes and improvements across Rekha</p>
          </div>
        </div>

        <div className="space-y-6">
          {RELEASES.map((rel) => (
            <article
              key={rel.version}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="text-lg font-bold text-slate-900">{rel.version}</span>
                  <Badge variant={rel.badge === 'Latest' ? 'success' : 'info'}>{rel.badge}</Badge>
                </div>
                <span className="text-xs text-slate-500">{rel.date}</span>
              </div>
              <h2 className="mt-2 text-sm font-semibold text-slate-800">{rel.title}</h2>
              <ul className="mt-4 space-y-2">
                {rel.changes.map((c) => (
                  <li key={c} className="flex items-start gap-2 text-sm text-slate-600">
                    <CheckCircle2 className="h-4 w-4 text-teal-600 shrink-0 mt-0.5" />
                    <span>{c}</span>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </main>
    </div>
  );
}

