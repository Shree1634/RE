import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import type { PresentationMode } from '../../types/property.ts';
import styles from './AppShell.module.css';

type BackActionConfig = {
  label: string;
  ariaLabel: string;
  onBack: () => void;
};

type AppShellProps = {
  buildingName: string;
  demoNotice: string;
  debugMode: boolean;
  presentationMode: PresentationMode;
  preserveScrollOnSkip?: boolean;
  backAction?: BackActionConfig;
  onTogglePresentationMode: () => void;
  onToggleDebug?: () => void;
  onGoHome: () => void;
  navigationBar?: ReactNode;
  children: ReactNode;
};

export function AppShell({
  buildingName,
  demoNotice,
  debugMode,
  presentationMode,
  preserveScrollOnSkip = false,
  backAction,
  onTogglePresentationMode,
  onToggleDebug,
  onGoHome,
  navigationBar,
  children,
}: AppShellProps) {
  const isShowcase = presentationMode === 'immersive';
  const [noticeOpen, setNoticeOpen] = useState(false);
  const [modeAnnouncement, setModeAnnouncement] = useState('');
  const prevModeRef = useRef(presentationMode);
  const noticeId = useId();
  const noticeTriggerRef = useRef<HTMLButtonElement>(null);
  const noticePopoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isShowcase) {
      setNoticeOpen(false);
    }
  }, [isShowcase]);

  useEffect(() => {
    if (prevModeRef.current === presentationMode) {
      return;
    }
    prevModeRef.current = presentationMode;
    setModeAnnouncement(
      presentationMode === 'immersive'
        ? 'Immersive view active.'
        : 'Standard view active.',
    );
  }, [presentationMode]);

  useEffect(() => {
    if (!noticeOpen || !isShowcase) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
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
  }, [isShowcase, noticeOpen]);

  const handleSkipToMain = (event: React.MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    const mainEl = document.getElementById('main-content');
    if (isShowcase || (preserveScrollOnSkip && window.scrollY > 0)) {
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

      <p className="sr-only" aria-live="polite">
        {modeAnnouncement}
      </p>

      <header className={`${styles.header} ${isShowcase ? styles.headerShowcase : ''}`}>
        <div
          className={`${styles.headerInner} ${
            isShowcase ? styles.headerInnerShowcase : ''
          }`}
        >
          {isShowcase && backAction ? (
            <nav aria-label="Exploration navigation" className={styles.backNavWrap}>
              <button
                type="button"
                className={`${styles.brandButton} ${styles.brandButtonShowcase}`}
                onClick={backAction.onBack}
                aria-label={backAction.ariaLabel}
              >
                <span aria-hidden="true">←</span>
                <span className={styles.brandName}>{backAction.label}</span>
              </button>
            </nav>
          ) : (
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
          )}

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
              {isShowcase
                ? 'Illustrative Concept'
                : 'Fictional Prototype · Illustrative Data Only'}
            </span>
            <span
              className={`${styles.demoBadge} ${
                isShowcase ? styles.demoBadgeShowcase : ''
              }`}
            >
              <span>
                Demo<span className={styles.demoSuffix}> Concept</span>
              </span>
            </span>

            <button
              type="button"
              className={`${styles.modeToggleButton} ${
                isShowcase ? styles.modeToggleShowcase : ''
              }`}
              onClick={onTogglePresentationMode}
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                className={styles.modeToggleIcon}
              >
                {isShowcase ? (
                  <>
                    <rect x="2" y="2.5" width="7" height="11" rx="1.2" />
                    <rect x="11" y="2.5" width="3" height="11" rx="1" />
                  </>
                ) : (
                  <>
                    <path d="M2.5 5.5V2.5h3" />
                    <path d="M13.5 5.5V2.5h-3" />
                    <path d="M2.5 10.5v3h3" />
                    <path d="M13.5 10.5v3h-3" />
                  </>
                )}
              </svg>
              <span>{isShowcase ? 'Standard View' : 'Immersive View'}</span>
            </button>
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
