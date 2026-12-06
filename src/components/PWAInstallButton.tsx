import { useState } from 'react';
import { Download, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, isMobile, install } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-sky-500 text-slate-950 hover:bg-sky-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
      >
        <Download className="w-3.5 h-3.5" aria-hidden="true" />
        <span>Install App</span>
      </button>
    );
  }

  if (!isIOS && !isMobile) {
    return null;
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setShowGuideModal(true)}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-[#0C1320] text-sky-300 border border-sky-500/40 hover:bg-sky-500/15 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
      >
        <Smartphone className="w-3.5 h-3.5" aria-hidden="true" />
        <span>Install App</span>
      </button>

      {showGuideModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-install-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
        >
          <div className="w-full max-w-sm bg-[#0B111C] border border-slate-800 rounded-2xl p-5 shadow-2xl">
            <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-800/80">
              <h3 id="pwa-install-title" className="text-sm font-semibold text-slate-100">
                {isIOS ? 'Install GroovyCore on iPhone / iPad' : 'Install GroovyCore on Mobile'}
              </h3>
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                aria-label="Close install instructions"
                className="p-1 text-slate-400 hover:text-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isIOS ? (
              <ol className="mt-4 space-y-3 text-xs text-slate-300 leading-relaxed">
                <li className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-md bg-sky-500/15 border border-sky-500/30 text-sky-300 font-mono font-semibold flex items-center justify-center shrink-0">
                    1
                  </span>
                  <span>
                    Open this page in <strong>Safari</strong> and tap the{' '}
                    <span className="inline-flex items-center gap-1 text-sky-300 font-medium">
                      <Share className="w-3.5 h-3.5 inline" aria-hidden="true" /> Share
                    </span>{' '}
                    button in the browser toolbar.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-md bg-sky-500/15 border border-sky-500/30 text-sky-300 font-mono font-semibold flex items-center justify-center shrink-0">
                    2
                  </span>
                  <span>
                    Scroll down and tap <strong>Add to Home Screen</strong>.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-md bg-sky-500/15 border border-sky-500/30 text-sky-300 font-mono font-semibold flex items-center justify-center shrink-0">
                    3
                  </span>
                  <span>
                    Tap <strong>Add</strong> to launch GroovyCore full-screen from your home screen.
                  </span>
                </li>
              </ol>
            ) : (
              <ol className="mt-4 space-y-3 text-xs text-slate-300 leading-relaxed">
                <li className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-md bg-sky-500/15 border border-sky-500/30 text-sky-300 font-mono font-semibold flex items-center justify-center shrink-0">
                    1
                  </span>
                  <span>
                    Open your mobile browser menu (<strong>⋮</strong> or <strong>⋯</strong>).
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-md bg-sky-500/15 border border-sky-500/30 text-sky-300 font-mono font-semibold flex items-center justify-center shrink-0">
                    2
                  </span>
                  <span>
                    Tap <strong>Install app</strong> or <strong>Add to Home screen</strong>.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-md bg-sky-500/15 border border-sky-500/30 text-sky-300 font-mono font-semibold flex items-center justify-center shrink-0">
                    3
                  </span>
                  <span>
                    Confirm to use GroovyCore offline like a native app.
                  </span>
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuideModal(false)}
              className="mt-5 w-full py-2 text-xs font-semibold rounded-xl bg-sky-500 text-slate-950 hover:bg-sky-400 transition-colors cursor-pointer"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
}
