import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Shield, FileText, Cookie } from 'lucide-react';

function LegalLayout({
  title,
  updated,
  icon: Icon,
  children,
}: {
  title: string;
  updated: string;
  icon: React.ComponentType<{ className?: string }>;
  children: React.ReactNode;
}) {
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
            <Link to="/updates" className="hover:text-slate-900">Updates</Link>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-10 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700 border border-teal-100">
              <Icon className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
              <p className="text-xs text-slate-500">Last updated: {updated}</p>
            </div>
          </div>

          <div className="mt-8 space-y-6 text-sm text-slate-700 leading-relaxed">{children}</div>
        </div>
      </main>
    </div>
  );
}

export function TermsPage() {
  return (
    <LegalLayout title="Terms of Service" updated="December 2026" icon={FileText}>
      <section>
        <h2 className="text-base font-semibold text-slate-900">1. Acceptance of Terms</h2>
        <p className="mt-1.5">
          By accessing or using Rekha, you agree to be bound by these Terms of Service. If you are using Rekha on behalf
          of a school or educational institution, you represent that you have authority to accept these terms.
        </p>
      </section>
      <section>
        <h2 className="text-base font-semibold text-slate-900">2. Classroom & Whiteboard Content</h2>
        <p className="mt-1.5">
          Teachers and students retain ownership of all whiteboard lessons, uploaded images, PDFs, and recordings created
          in Rekha. You are responsible for ensuring you have the right to share any educational materials uploaded to your
          classrooms.
        </p>
      </section>
      <section>
        <h2 className="text-base font-semibold text-slate-900">3. Live Sessions & Recording Consent</h2>
        <p className="mt-1.5">
          When recording a lesson or enabling live student audio in a classroom session, teachers are responsible for
          informing participants in accordance with applicable school and local privacy policies.
        </p>
      </section>
      <section>
        <h2 className="text-base font-semibold text-slate-900">4. Acceptable Use</h2>
        <p className="mt-1.5">
          You agree not to misuse the platform, disrupt live classroom sessions, or attempt unauthorized access to other
          users&apos; classrooms or whiteboards.
        </p>
      </section>
    </LegalLayout>
  );
}

export function PrivacyPage() {
  return (
    <LegalLayout title="Privacy Policy" updated="December 2026" icon={Shield}>
      <section>
        <h2 className="text-base font-semibold text-slate-900">1. Information We Collect</h2>
        <p className="mt-1.5">
          Rekha collects only the information needed to provide your teaching and learning workspace: your name, email
          address, role (teacher or student), classroom memberships, whiteboard data, and live session attendance records.
        </p>
      </section>
      <section>
        <h2 className="text-base font-semibold text-slate-900">2. Local Offline Storage & Recordings</h2>
        <p className="mt-1.5">
          Whiteboard drafts are cached locally in your browser&apos;s IndexedDB for offline resilience. Lesson video
          recordings are processed locally in your browser and downloaded directly to your device; they are not uploaded
          unless you explicitly share them.
        </p>
      </section>
      <section>
        <h2 className="text-base font-semibold text-slate-900">3. Live Audio & Classroom Chat</h2>
        <p className="mt-1.5">
          Live classroom voice streams are transmitted peer-to-peer via WebRTC between the student and teacher during active
          sessions. Chat messages and attendance logs are stored per session so teachers can manage their classes.
        </p>
      </section>
      <section>
        <h2 className="text-base font-semibold text-slate-900">4. Data Security</h2>
        <p className="mt-1.5">
          We use industry-standard encryption in transit (HTTPS) and hashed authentication credentials. We never sell your
          personal or classroom data to third parties.
        </p>
      </section>
    </LegalLayout>
  );
}

export function CookiesPage() {
  return (
    <LegalLayout title="Cookie Policy" updated="December 2026" icon={Cookie}>
      <section>
        <h2 className="text-base font-semibold text-slate-900">1. How Rekha Uses Cookies & Storage</h2>
        <p className="mt-1.5">
          Rekha uses essential browser storage (`localStorage` and `IndexedDB`) to keep you signed in, remember your
          preferred toolbar layout and pen colors, and preserve offline whiteboard edits.
        </p>
      </section>
      <section>
        <h2 className="text-base font-semibold text-slate-900">2. Types of Storage Used</h2>
        <ul className="mt-1.5 list-disc pl-5 space-y-1">
          <li><strong>Essential Authentication:</strong> Keeps your session active across page reloads.</li>
          <li><strong>Workspace Preferences:</strong> Saves toolbar position (horizontal/vertical), grid visibility, and dismissed update notices.</li>
          <li><strong>Offline Lesson Cache:</strong> Stores whiteboard pages in IndexedDB so work is never lost if your connection drops.</li>
        </ul>
      </section>
      <section>
        <h2 className="text-base font-semibold text-slate-900">3. Managing Cookies</h2>
        <p className="mt-1.5">
          You can clear cookies and site data at any time through your browser settings. Note that clearing essential
          storage will sign you out and remove unsynced offline drafts.
        </p>
      </section>
    </LegalLayout>
  );
}

