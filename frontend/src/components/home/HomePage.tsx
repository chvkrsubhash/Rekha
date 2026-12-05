import { Link } from 'react-router-dom';
import {
  PenTool,
  Users,
  Video,
  Sigma,
  Languages,
  WifiOff,
  ArrowRight,
  CheckCircle2,
  Sparkles,
  Presentation,
  ClipboardPaste,
  Eraser,
} from 'lucide-react';
import { useAuthStore } from '@/store';
import { Button } from '@/components/ui/Button';

const FEATURES = [
  {
    icon: PenTool,
    title: 'Infinite Teaching Canvas',
    description:
      'Pressure-sensitive freehand pen, highlighter with independent colors, shapes, sticky notes, and multi-page lessons.',
  },
  {
    icon: Users,
    title: 'Live Classroom & Attendance',
    description:
      'Real-time synchronized board, live watching count, exportable attendance logs, two-way class chat, and live student voice.',
  },
  {
    icon: Presentation,
    title: 'Distraction-Free Present Mode',
    description:
      'Full-screen teaching with laser pointer, spotlight, screen curtain, class timer, and instant pen/highlighter color switching.',
  },
  {
    icon: Video,
    title: 'Lesson Video & Audio Recording',
    description:
      'Record your whiteboard canvas with your voice directly in the browser and download ready-to-share WebM lessons.',
  },
  {
    icon: Sigma,
    title: 'Built-in Math & STEM Tools',
    description:
      'Insert LaTeX equations via KaTeX, plot interactive function graphs, import PDFs, and paste diagrams straight from your clipboard.',
  },
  {
    icon: Languages,
    title: 'Multilingual & Offline-Ready',
    description:
      'Full support for English, Telugu, and Hindi text, plus automatic local IndexedDB saving so you never lose a lesson.',
  },
];

const HIGHLIGHTS = [
  { icon: ClipboardPaste, text: 'Paste screenshots & images directly with Ctrl+V' },
  { icon: Eraser, text: 'Whole-stroke & precision partial brush eraser modes' },
  { icon: WifiOff, text: 'Works offline with automatic sync when reconnected' },
];

export function HomePage() {
  const { isAuthenticated, user } = useAuthStore();
  const dashboardPath = user?.role === 'student' ? '/student' : '/dashboard';

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900">
      {/* Navbar */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-teal-600 to-emerald-600 text-white font-bold text-lg shadow-sm">
              R
            </div>
            <span className="text-xl font-bold tracking-tight text-slate-900">Rekha</span>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <a href="#features" className="hover:text-slate-900 transition-colors">
              Features
            </a>
            <Link to="/updates" className="hover:text-slate-900 transition-colors">
              Version Updates
            </Link>
            <Link to="/join" className="hover:text-slate-900 transition-colors">
              Join Class
            </Link>
          </nav>

          <div className="flex items-center gap-2.5">
            {isAuthenticated ? (
              <Link to={dashboardPath}>
                <Button size="sm" rightIcon={<ArrowRight className="h-4 w-4" />}>
                  Go to Dashboard
                </Button>
              </Link>
            ) : (
              <>
                <Link to="/login">
                  <Button size="sm" variant="ghost">
                    Sign In
                  </Button>
                </Link>
                <Link to="/register">
                  <Button size="sm" rightIcon={<ArrowRight className="h-4 w-4" />}>
                    Get Started
                  </Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-teal-50/70 via-white to-white pt-16 pb-20 sm:pt-24 sm:pb-28">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 text-center">
          <Link
            to="/updates"
            className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-teal-50 px-3.5 py-1 text-xs font-semibold text-teal-800 hover:bg-teal-100 transition-colors"
          >
            <Sparkles className="h-3.5 w-3.5 text-teal-600" />
            v1.1.0 is here — Horizontal toolbar, partial eraser, live attendance & voice
            <ArrowRight className="h-3 w-3" />
          </Link>

          <h1 className="mx-auto mt-6 max-w-3xl text-4xl font-extrabold tracking-tight text-slate-900 sm:text-6xl">
            The whiteboard built for{' '}
            <span className="bg-gradient-to-r from-teal-600 to-emerald-600 bg-clip-text text-transparent">
              real classrooms
            </span>
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-base sm:text-lg text-slate-600 leading-relaxed">
            Teach effortlessly with a fast, distraction-free canvas, live student attendance,
            two-way classroom chat, voice participation, and built-in lesson recording.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            {isAuthenticated ? (
              <Link to={dashboardPath}>
                <Button size="lg" rightIcon={<ArrowRight className="h-4 w-4" />}>
                  Open Your Workspace
                </Button>
              </Link>
            ) : (
              <>
                <Link to="/register">
                  <Button size="lg" rightIcon={<ArrowRight className="h-4 w-4" />}>
                    Start Teaching Free
                  </Button>
                </Link>
                <Link to="/join">
                  <Button size="lg" variant="secondary">
                    Join a Classroom
                  </Button>
                </Link>
              </>
            )}
          </div>

          {/* Quick Highlights Strip */}
          <div className="mx-auto mt-12 flex max-w-3xl flex-wrap items-center justify-center gap-4 sm:gap-8 text-xs sm:text-sm text-slate-600">
            {HIGHLIGHTS.map((item) => (
              <div key={item.text} className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-teal-600 shrink-0" />
                <span>{item.text}</span>
              </div>
            ))}
          </div>

          {/* Visual Canvas Preview Card */}
          <div className="mx-auto mt-14 max-w-5xl rounded-2xl border border-slate-200 bg-white p-2 shadow-xl shadow-slate-200/60">
            <div className="rounded-xl border border-slate-100 bg-slate-50 overflow-hidden">
              <div className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-2.5">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-red-400" />
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                  <span className="ml-2 text-xs font-medium text-slate-500">
                    Physics 101 — Kinematics & Vectors
                  </span>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 font-medium text-emerald-700 border border-emerald-200">
                    28 watching
                  </span>
                  <span className="rounded-full bg-teal-50 px-2.5 py-0.5 font-medium text-teal-700 border border-teal-200">
                    Live Audio On
                  </span>
                </div>
              </div>
              <div className="relative h-64 sm:h-80 bg-white bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] [background-size:20px_20px] flex items-center justify-center p-6">
                <div className="text-center space-y-3">
                  <div className="inline-block rounded-lg border border-amber-200 bg-amber-50 px-4 py-2 text-sm font-medium text-amber-900 shadow-sm">
                    v = u + at &nbsp;|&nbsp; s = ut + ½at²
                  </div>
                  <p className="text-xs text-slate-400">
                    Interactive canvas · Horizontal toolbar · Instant PNG & Video export
                  </p>
                </div>
                <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-1.5 shadow-md">
                  <span className="h-6 w-6 rounded-md bg-teal-50 text-teal-700 flex items-center justify-center text-xs font-bold">
                    P
                  </span>
                  <span className="h-6 w-6 rounded-md hover:bg-slate-100 text-slate-600 flex items-center justify-center text-xs font-bold">
                    H
                  </span>
                  <span className="h-6 w-6 rounded-md hover:bg-slate-100 text-slate-600 flex items-center justify-center text-xs font-bold">
                    E
                  </span>
                  <span className="h-4 w-px bg-slate-200" />
                  <span className="h-4 w-4 rounded-full bg-slate-900 border border-slate-300" />
                  <span className="h-4 w-4 rounded-full bg-amber-400 border border-slate-300" />
                  <span className="h-4 w-4 rounded-full bg-teal-600 border border-slate-300" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section id="features" className="py-20 bg-white">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto">
            <h2 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Everything you need to teach live or record lessons
            </h2>
            <p className="mt-3 text-base text-slate-600">
              Designed for speed, clarity, and reliability — from solo lesson recording to full interactive classrooms.
            </p>
          </div>

          <div className="mt-14 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => {
              const Icon = f.icon;
              return (
                <div
                  key={f.title}
                  className="rounded-2xl border border-slate-200 bg-slate-50/50 p-6 transition-all hover:border-teal-300 hover:bg-white hover:shadow-md"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-700 border border-teal-100">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-lg font-semibold text-slate-900">{f.title}</h3>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">{f.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* CTA Banner */}
      <section className="py-16 bg-slate-900 text-white">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 text-center">
          <h2 className="text-2xl sm:text-3xl font-bold">Ready to start your next class?</h2>
          <p className="mt-3 text-sm sm:text-base text-slate-300">
            Create a whiteboard, invite your students with a 6-character code, and teach in real time.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link to={isAuthenticated ? dashboardPath : '/register'}>
              <Button size="lg" rightIcon={<ArrowRight className="h-4 w-4" />}>
                {isAuthenticated ? 'Go to Dashboard' : 'Create Free Account'}
              </Button>
            </Link>
            <Link to="/updates">
              <Button size="lg" variant="secondary">
                See What&apos;s New
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Footer with Terms, Privacy, Cookies, Version Updates */}
      <footer className="mt-auto border-t border-slate-200 bg-slate-50 py-10">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <span className="font-bold text-slate-800">Rekha</span>
            <span>·</span>
            <span>Interactive Teaching Whiteboard</span>
            <span>·</span>
            <span>© {new Date().getFullYear()} AkashaVyom Labs</span>
          </div>

          <div className="flex flex-wrap items-center gap-5 font-medium">
            <Link to="/updates" className="hover:text-slate-900 transition-colors">
              Version Updates
            </Link>
            <Link to="/terms" className="hover:text-slate-900 transition-colors">
              Terms of Service
            </Link>
            <Link to="/privacy" className="hover:text-slate-900 transition-colors">
              Privacy Policy
            </Link>
            <Link to="/cookies" className="hover:text-slate-900 transition-colors">
              Cookie Policy
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

