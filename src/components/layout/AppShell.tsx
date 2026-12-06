import type { ReactNode } from 'react';
import styles from './AppShell.module.css';

type AppShellProps = {
  buildingName: string;
  demoNotice: string;
  debugMode: boolean;
  onToggleDebug?: () => void;
  onGoHome: () => void;
  navigationBar?: ReactNode;
  children: ReactNode;
};

export function AppShell({
  buildingName,
  demoNotice,
  debugMode,
  onToggleDebug,
  onGoHome,
  navigationBar,
  children,
}: AppShellProps) {
  const handleSkipToMain = (event: React.MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    const mainEl = document.getElementById('main-content');
    mainEl?.focus();
    mainEl?.scrollIntoView();
  };

  return (
    <div className={styles.shell}>
      <a className="skip-link" href="#main-content" onClick={handleSkipToMain}>
        Skip to explorer content
      </a>

      <header className={styles.header}>
        <div className={styles.headerInner}>
          <button
            type="button"
            className={styles.brandButton}
            onClick={onGoHome}
            aria-label={`${buildingName} — return to Building Overview`}
          >
            <span className={styles.brandName}>{buildingName}</span>
          </button>

          <div className={styles.headerMeta}>
            <span className={styles.headerQualifier}>
              Fictional Prototype · Illustrative Data Only
            </span>
            <span className={styles.demoBadge}>Demo Concept</span>
          </div>
        </div>
      </header>

      {navigationBar}

      <main id="main-content" tabIndex={-1} className={styles.main}>
        {children}
      </main>

      <footer className={styles.footer}>
        <div className={styles.footerInner}>
          <div className={styles.footerTools}>
            <p className={styles.footerNote}>{demoNotice}</p>
            {onToggleDebug ? (
              <button
                type="button"
                aria-pressed={debugMode}
                className={`${styles.debugToggleButton} ${
                  debugMode ? styles.debugToggleButtonActive : ''
                }`}
                onClick={onToggleDebug}
              >
                Hotspot Debug: {debugMode ? 'On' : 'Off'}
              </button>
            ) : null}
          </div>
        </div>
      </footer>
    </div>
  );
}
