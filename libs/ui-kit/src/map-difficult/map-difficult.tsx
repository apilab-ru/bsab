import './map-difficult.scss';
import { type MapDiffiDetail } from '@bsab/api/map/map';

export interface MapDifficultProps {
  details: MapDiffiDetail[];
  className?: string;
}

export const DIFFICULT_MAP: Record<string, string> = {
  easy: 'Easy',
  expert: 'Expert',
  expertPlus: 'Expert+',
  hard: 'Hard',
  normal: 'Normal',
};

/**
 * Keeps the first item of each difficulty.
 */
export function getUniqDifficulties(
  details: MapDiffiDetail[]
): MapDiffiDetail[] {
  return details.filter(
    (it, index) =>
      index === details.findIndex((orig) => orig.difficulty === it.difficulty)
  );
}

export function MapDifficult({ details, className }: MapDifficultProps) {
  const round = (nps: number) => Math.round(nps * 100) / 100;

  if (!details) {
    console.trace('details');

    return null;
  }

  const uniqList = getUniqDifficulties(details);

  return (
    <div className={'difficultRoot ' + className}>
      {uniqList.map((dif) => (
        <span
          className={'difficult -' + dif.difficulty}
          key={dif.difficulty}
          title={JSON.stringify(dif)}
        >
          <b>{round(dif.nps)}</b>
          {DIFFICULT_MAP[dif.difficulty]}
        </span>
      ))}
    </div>
  );
}

export default MapDifficult;
