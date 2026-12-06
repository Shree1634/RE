import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import styles from './AppShell.module.css';

type AppShellProps = {
  buildingName: string;
  demoNotice: string;
  debugMode: boolean;
  layoutVariant?: 'standard' | 'showcase';
  onToggleDebug?: () => void;
  onGoHome: () => void;
  navigationBar?: ReactNode;
  children: ReactNode;
};

export function AppShell({
  buildingName,
  demoNotice,
  debugMode,
  layoutVariant = 'standard',
  onToggleDebug,
  onGoHome,
  navigationBar,
  children,
}: AppShellProps) {
  const isShowcase = layoutVariant === 'showcase';
  const [noticeOpen, setNoticeOpen] = useState(false);
  const noticeId = useId();
  const noticeTriggerRef = useRef<HTMLButtonElement>(null);

  const noticePopoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!noticeOpen) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setNoticeOpen(false);
        noticeTriggerRef.current?.focus();
      }
    };

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (!target) {
        return;
      }
      if (
        noticePopoverRef.current?.contains(target) ||
        noticeTriggerRef.current?.contains(target)
      ) {
        return;
      }
      setNoticeOpen(false);
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('pointerdown', handlePointerDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [noticeOpen]);

  const handleSkipToMain = (event: React.MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    const mainEl = document.getElementById('main-content');
    if (isShowcase && window.scrollY > 0) {
      mainEl?.focus({ preventScroll: true });
      return;
    }
    mainEl?.focus();
    mainEl?.scrollIntoView();
  };

  return (
    <div className={`${styles.shell} ${isShowcase ? styles.shellShowcase : ''}`}>
      <a className="skip-link" href="#main-content" onClick={handleSkipToMain}>
        Skip to explorer content
      </a>

      <header className={`${styles.header} ${isShowcase ? styles.headerShowcase : ''}`}>
        <div
          className={`${styles.headerInner} ${
            isShowcase ? styles.headerInnerShowcase : ''
          }`}
        >
          <button
            type="button"
            className={`${styles.brandButton} ${
              isShowcase ? styles.brandButtonShowcase : ''
            }`}
            onClick={onGoHome}
            aria-label={`${buildingName} — return to Building Overview`}
          >
            <span className={styles.brandName}>{buildingName}</span>
          </button>

          <div
            className={`${styles.headerMeta} ${
              isShowcase ? styles.headerMetaShowcase : ''
            }`}
          >
            <span
              className={`${styles.headerQualifier} ${
                isShowcase ? styles.headerQualifierShowcase : ''
              }`}
            >
              {isShowcase ? 'Illustrative Concept' : 'Fictional Prototype · Illustrative Data Only'}
            </span>
            <span
              className={`${styles.demoBadge} ${
                isShowcase ? styles.demoBadgeShowcase : ''
              }`}
            >
              Demo Concept
            </span>
          </div>
        </div>
      </header>

      {navigationBar}

      <main
        id="main-content"
        tabIndex={-1}
        className={`${styles.main} ${isShowcase ? styles.mainShowcase : ''}`}
      >
        {children}
      </main>

      {isShowcase ? (
        <div className={styles.showcaseFooter}>
          <div className={styles.showcaseFooterLeft}>
            <div className={styles.noticeAnchor}>
              <button
                ref={noticeTriggerRef}
                type="button"
                className={styles.noticeTrigger}
                aria-expanded={noticeOpen}
                aria-controls={noticeId}
                onClick={() => setNoticeOpen((prev) => !prev)}
              >
                <span aria-hidden="true">ⓘ</span>
                <span>Notice</span>
              </button>

              <div
                ref={noticePopoverRef}
                id={noticeId}
                role="region"
                aria-label="Fictional demonstration disclaimer"
                className={noticeOpen ? styles.noticePopover : 'sr-only'}
              >
                <p className={styles.noticePopoverText}>{demoNotice}</p>
                {noticeOpen ? (
                  <button
                    type="button"
                    className={styles.noticeCloseButton}
                    onClick={() => {
                      setNoticeOpen(false);
                      noticeTriggerRef.current?.focus();
                    }}
                  >
                    Dismiss
                  </button>
                ) : null}
              </div>
            </div>
          </div>

          {onToggleDebug ? (
            <div className={styles.showcaseFooterRight}>
              <button
                type="button"
                aria-pressed={debugMode}
                className={`${styles.debugToggleButton} ${styles.debugToggleShowcase} ${
                  debugMode ? styles.debugToggleShowcaseActive : ''
                }`}
                onClick={onToggleDebug}
              >
                Hotspot Debug: {debugMode ? 'On' : 'Off'}
              </button>
            </div>
          ) : null}
        </div>
      ) : (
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
      )}
    </div>
  );
}
