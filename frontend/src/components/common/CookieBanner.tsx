import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Cookie } from 'lucide-react';
import { Button } from '@/components/ui/Button';

const COOKIE_KEY = 'rekha-cookie-consent';

export function CookieBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!localStorage.getItem(COOKIE_KEY)) {
      setVisible(true);
    }
  }, []);

  const accept = (choice: 'all' | 'essential') => {
    localStorage.setItem(COOKIE_KEY, choice);
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div className="fixed bottom-4 left-4 right-4 z-[300] mx-auto max-w-3xl rounded-2xl border border-slate-200 bg-white/95 p-4 shadow-xl backdrop-blur-md">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <Cookie className="h-5 w-5 text-teal-600 shrink-0 mt-0.5" />
          <p className="text-xs text-slate-600 leading-relaxed">
            Rekha uses essential storage and cookies to keep you signed in, save your whiteboard offline, and remember your toolbar preferences. Read our{' '}
            <Link to="/cookies" className="font-medium text-teal-700 underline">
              Cookie Policy
            </Link>{' '}
            and{' '}
            <Link to="/privacy" className="font-medium text-teal-700 underline">
              Privacy Policy
            </Link>
            .
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Button size="sm" variant="secondary" onClick={() => accept('essential')}>
            Essential Only
          </Button>
          <Button size="sm" onClick={() => accept('all')}>
            Accept All
          </Button>
        </div>
      </div>
    </div>
  );
}

