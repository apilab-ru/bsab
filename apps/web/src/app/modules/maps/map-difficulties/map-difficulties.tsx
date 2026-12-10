import styles from './map-difficulties.module.scss';
import { type MapDiffiDetail } from '@bsab/api/map/map';
import {
  DIFFICULT_MAP,
  getUniqDifficulties,
} from '@bsab/ui-kit/map-difficult/map-difficult';

interface MapDifficultiesProps {
  details: MapDiffiDetail[];
  className?: string;
}

/**
 * Shows each difficulty of a map with its notes per second.
 */
export function MapDifficulties({
  details,
  className = '',
}: MapDifficultiesProps) {
  return (
    <div className={styles.difficulties + ' ' + className}>
      {getUniqDifficulties(details || []).map(({ difficulty, nps }) => (
        <span
          className={styles.difficulty}
          data-difficulty={difficulty}
          key={difficulty}
          title="Notes per second"
        >
          {DIFFICULT_MAP[difficulty] || difficulty} · {nps.toFixed(2)}
        </span>
      ))}
    </div>
  );
}

export default MapDifficulties;
