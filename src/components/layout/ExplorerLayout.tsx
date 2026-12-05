import { useEffect, useRef, type ReactNode } from 'react';
import styles from './ExplorerLayout.module.css';

type ExplorerLayoutProps = {
  id?: string;
  headingId?: string;
  eyebrow: string;
  title: string;
  headingLevel?: 'h1' | 'h2';
  description?: string;
  focusHeadingOnMount?: boolean;
  badges?: string[];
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
  badges = [],
  stage,
  children,
}: ExplorerLayoutProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (focusHeadingOnMount) {
      headingRef.current?.focus({ preventScroll: true });
    }
  }, [focusHeadingOnMount, title]);

  const HeadingTag = headingLevel;

  return (
    <section id={id} className={styles.workspace} aria-label={title}>
      <div className={styles.stageColumn}>{stage}</div>

      <div className={styles.panel}>
        <header>
          <p className={styles.eyebrow}>{eyebrow}</p>
          <HeadingTag
            id={headingId}
            ref={headingRef}
            tabIndex={-1}
            className={styles.heading}
          >
            {title}
          </HeadingTag>
        </header>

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
      </div>
    </section>
  );
}
