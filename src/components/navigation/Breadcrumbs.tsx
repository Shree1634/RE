import { useEffect, useRef } from 'react';
import type {
  Apartment,
  Building,
  ExplorationLevel,
  ExplorationSelection,
  Floor,
  Room,
} from '../../types/property.ts';
import {
  INITIAL_SELECTION,
  selectApartment,
  selectFloor,
} from '../../app/exploration-state.ts';
import styles from './Breadcrumbs.module.css';

type BreadcrumbsProps = {
  building: Building;
  level: ExplorationLevel;
  floor: Floor | null;
  apartment: Apartment | null;
  room: Room | null;
  onNavigate: (next: ExplorationSelection) => void;
  onBack: () => void;
};

type CrumbEntry = {
  key: string;
  label: string;
  selection: ExplorationSelection;
};

export function Breadcrumbs({
  building,
  level,
  floor,
  apartment,
  room,
  onNavigate,
  onBack,
}: BreadcrumbsProps) {
  const currentCrumbRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = currentCrumbRef.current;
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
  }, [level, floor?.id, apartment?.id, room?.id]);

  const crumbs: CrumbEntry[] = [
    {
      key: 'building',
      label: building.name,
      selection: INITIAL_SELECTION,
    },
  ];

  if (floor) {
    crumbs.push({
      key: floor.id,
      label: floor.shortLabel,
      selection: selectFloor(floor.id),
    });
  }

  if (floor && apartment) {
    crumbs.push({
      key: apartment.id,
      label: apartment.label,
      selection: selectApartment(floor.id, apartment.id),
    });
  }

  if (room) {
    crumbs.push({
      key: room.id,
      label: room.name,
      selection: {
        level: 'room',
        floorId: floor?.id ?? null,
        apartmentId: apartment?.id ?? null,
        roomId: room.id,
      },
    });
  }

  const backLabel = (() => {
    switch (level) {
      case 'room':
        return apartment ? `Back to ${apartment.label}` : 'Back to Apartment';
      case 'apartment':
        return floor ? `Back to ${floor.shortLabel}` : 'Back to Floor';
      case 'floor':
        return `Back to ${building.name}`;
      case 'building':
        return null;
    }
  })();

  return (
    <nav className={styles.nav} aria-label="Exploration path">
      <div className={styles.navInner}>
        {backLabel ? (
          <button
            type="button"
            className={styles.backButton}
            onClick={onBack}
          >
            <span aria-hidden="true">←</span>
            <span className={styles.backButtonLabel}>{backLabel}</span>
          </button>
        ) : null}

        <ol className={styles.trail}>
          {crumbs.map((crumb, index) => {
            const isLast = index === crumbs.length - 1;
            return (
              <li key={crumb.key} className={styles.item}>
                {index > 0 ? (
                  <span className={styles.separator} aria-hidden="true">
                    /
                  </span>
                ) : null}
                {isLast ? (
                  <span
                    ref={currentCrumbRef}
                    className={styles.currentCrumb}
                    aria-current="page"
                  >
                    {crumb.label}
                  </span>
                ) : (
                  <button
                    type="button"
                    className={styles.crumbButton}
                    onClick={() => onNavigate(crumb.selection)}
                  >
                    {crumb.label}
                  </button>
                )}
              </li>
            );
          })}
        </ol>
      </div>
    </nav>
  );
}
