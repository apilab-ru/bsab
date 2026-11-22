import styles from './cinema.module.scss';
import { type MapCinema } from "@bsab/api/map/map";
import { type SyntheticEvent } from "react";
import { clickable } from "@bsab/ui-kit/a11y/clickable";

export interface CinemaProps {
  cinema: MapCinema | undefined;
  click: () => void;
}

export function Cinema({ cinema, click }: CinemaProps) {
  const handleClick = (event: SyntheticEvent) => {
    event.stopPropagation();
    event.preventDefault();

    click();
  }

  return (
    <div className={styles.cinema} { ...clickable(handleClick) }>
      Cinema:
      { !!cinema &&
        <span className={styles.item}>have</span>
      }
      { cinema?.videoFile &&
        <span className={styles.item}>with file</span>
      }
      { !cinema &&
        <span className={styles.item + ' ' + styles.not }>haven&apos;t</span>
      }
    </div>
  );
}

export default Cinema;
