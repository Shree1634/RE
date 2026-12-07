import {
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import type { PresentationMode } from '../../types/property.ts';
import styles from './ExplorerLayout.module.css';

type ExplorerLayoutProps = {
  id?: string;
  headingId?: string;
  eyebrow: string;
  title: string;
  headingLevel?: 'h1' | 'h2';
  description?: string;
  focusHeadingOnMount?: boolean;
  presentationMode?: PresentationMode;
  stageAspectRatio?: string;
  stageMeta?: string;
  badges?: string[];
  stageNotice?: ReactNode;
  immersiveDockControls?: ReactNode;
  browseTriggerLabel?: string;
  drawerTitle?: string;
  drawerSubtitle?: string;
  drawerContent?: ReactNode;
  stage: ReactNode;
  children: ReactNode;
};

export function ExplorerLayout({
  id,
  headingId,
  eyebrow,
  title,
  headingLevel = 'h1',
  description,
  focusHeadingOnMount = false,
  presentationMode = 'standard',
  stageAspectRatio,
  stageMeta,
  badges = [],
  stageNotice,
  immersiveDockControls,
  browseTriggerLabel,
  drawerTitle,
  drawerSubtitle,
  drawerContent,
  stage,
  children,
}: ExplorerLayoutProps) {
  const isImmersive = presentationMode === 'immersive';
  const headingRef = useRef<HTMLHeadingElement>(null);
  const browseTriggerRef = useRef<HTMLButtonElement>(null);
  const drawerPanelRef = useRef<HTMLDivElement>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const drawerId = useId();
  const drawerTitleId = useId();

  useEffect(() => {
    if (focusHeadingOnMount) {
      headingRef.current?.focus({ preventScroll: true });
    }
  }, [focusHeadingOnMount, title]);

  useEffect(() => {
    setDrawerOpen(false);
  }, [title, presentationMode]);

  useEffect(() => {
    if (!isImmersive || !drawerOpen) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        setDrawerOpen(false);
        browseTriggerRef.current?.focus({ preventScroll: true });
      }
    };

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (!target) {
        return;
      }
      if (
        drawerPanelRef.current?.contains(target) ||
        browseTriggerRef.current?.contains(target)
      ) {
        return;
      }
      setDrawerOpen(false);
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('pointerdown', handlePointerDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [drawerOpen, isImmersive]);

  const HeadingTag = headingLevel;
  const stageStyle = stageAspectRatio
    ? ({ '--stage-aspect-ratio': stageAspectRatio } as CSSProperties)
    : undefined;

  const hasDrawer = Boolean(browseTriggerLabel && drawerContent);

  return (
    <section
      id={id}
      className={isImmersive ? styles.immersiveWorkspace : styles.workspace}
      style={stageStyle}
      aria-label={title}
    >
      <div className={isImmersive ? styles.immersiveStageColumn : styles.stageColumn}>
        <div
          className={
            isImmersive ? styles.immersiveFrameWrap : styles.standardFrameWrap
          }
        >
          <div className={styles.stageIdentityWrap}>{stage}</div>
        </div>
      </div>

      <div className={isImmersive ? styles.immersiveHudLayer : styles.panel}>
        <header className={isImmersive ? styles.topCenterHud : undefined}>
          {isImmersive ? (
            <div className={styles.titlePill}>
              <HeadingTag
                id={headingId}
                ref={headingRef}
                tabIndex={-1}
                className={styles.immersiveHeading}
              >
                {title}
              </HeadingTag>
              {stageMeta ? (
                <span className={styles.titleMeta}>{stageMeta}</span>
              ) : null}
            </div>
          ) : (
            <>
              <p className={styles.eyebrow}>{eyebrow}</p>
              <HeadingTag
                id={headingId}
                ref={headingRef}
                tabIndex={-1}
                className={styles.heading}
              >
                {title}
              </HeadingTag>
            </>
          )}
        </header>

        {!isImmersive ? (
          <>
            {description ? <p className={styles.description}>{description}</p> : null}

            {badges.length > 0 ? (
              <div className={styles.metaBadgeRow}>
                {badges.map((badge) => (
                  <span key={badge} className={styles.metaPill}>
                    {badge}
                  </span>
                ))}
              </div>
            ) : null}

            {children}
          </>
        ) : (
          <div className={styles.bottomHudWrap}>
            {hasDrawer || immersiveDockControls ? (
              <div className={styles.immersiveDock}>
                {hasDrawer ? (
                  <button
                    ref={browseTriggerRef}
                    type="button"
                    aria-expanded={drawerOpen}
                    aria-controls={drawerOpen ? drawerId : undefined}
                    className={`${styles.dockButton} ${
                      drawerOpen ? styles.dockButtonActive : ''
                    }`}
                    onClick={() => setDrawerOpen((prev) => !prev)}
                  >
                    <span>{browseTriggerLabel}</span>
                  </button>
                ) : null}
                {immersiveDockControls}
              </div>
            ) : null}

            {hasDrawer && drawerOpen ? (
              <div
                ref={drawerPanelRef}
                id={drawerId}
                role="region"
                aria-labelledby={drawerTitleId}
                className={styles.immersiveDrawer}
              >
                <div className={styles.drawerHeader}>
                  <div>
                    <h2 id={drawerTitleId} className={styles.drawerTitle}>
                      {drawerTitle ?? eyebrow}
                    </h2>
                    {drawerSubtitle ? (
                      <p className={styles.drawerSubtitle}>{drawerSubtitle}</p>
                    ) : null}
                  </div>
                  <button
                    type="button"
                    className={styles.drawerCloseButton}
                    onClick={() => {
                      setDrawerOpen(false);
                      browseTriggerRef.current?.focus({ preventScroll: true });
                    }}
                  >
                    Close
                  </button>
                </div>
                {drawerContent}
              </div>
            ) : null}

            {stageNotice ? (
              <div className={styles.stageNoticeWrap}>{stageNotice}</div>
            ) : null}
          </div>
        )}
      </div>
    </section>
  );
}
