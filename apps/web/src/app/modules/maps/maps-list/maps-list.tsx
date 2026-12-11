import { type FC, useEffect, useRef } from 'react';
import styles from './maps-list.module.scss';

import debounce from 'lodash/debounce';
import { type MapDetail } from '@bsab/api/map/map-detail';
import { useIsMobile } from '../../../helpers/use-is-mobile';
import MapCard from '../map-card/map-card';
import MapCardSkeleton from '../map-card-skeleton/map-card-skeleton';

interface MapsListProps {
  list: MapDetail[];
  showed: string[];
  isLoading: boolean;
  playingId: string | null;
  handleClick: (itemId: string) => void;
  togglePreview: (item: MapDetail) => void;
  /** Receives the index of the first visible map in the list. */
  changeVisibleIndex: (index: number) => void;
  /** The position is undefined after the list starts again from the first map. */
  offset?: number;
}

const FIRST_LOAD_SKELETONS = 12;
const NEXT_LOAD_SKELETONS = 4;

/**
 * Returns the index of the first map that the user sees. A card counts when at least half of it is below the toolbar.
 */
function getFirstVisibleIndex(
  scroller: HTMLElement,
  listLength: number
): number {
  const cards = Array.from(scroller.firstElementChild?.children || []).slice(
    0,
    listLength
  );
  const visibleTop =
    scroller.getBoundingClientRect().top +
    parseFloat(getComputedStyle(scroller).paddingTop);

  const index = cards.findIndex((card) => {
    const { top, height } = card.getBoundingClientRect();

    return top + height / 2 >= visibleTop;
  });

  return index === -1 ? Math.max(cards.length - 1, 0) : index;
}

const MapsList: FC<MapsListProps> = ({
  list,
  handleClick,
  togglePreview,
  showed,
  isLoading,
  playingId,
  changeVisibleIndex,
  offset,
}) => {
  const isMobile = useIsMobile();
  const listInnerRef = useRef<HTMLDivElement>(null);
  const skeletonCount = list.length
    ? NEXT_LOAD_SKELETONS
    : FIRST_LOAD_SKELETONS;

  const updateOffset = debounce((scroller: HTMLElement) => {
    changeVisibleIndex(getFirstVisibleIndex(scroller, list.length));
  }, 15);

  useEffect(() => {
    if (offset === undefined && listInnerRef.current) {
      listInnerRef.current.scrollTop = 0;
    }
  }, [offset]);

  return (
    <div
      className={styles.mapsList}
      onScroll={(event) => updateOffset(event.currentTarget)}
      ref={listInnerRef}
    >
      <div className={styles.grid}>
        {list.map((item) => (
          <MapCard
            item={item}
            key={item.id}
            isShowed={showed.includes(item.id)}
            isMobile={isMobile}
            isPlaying={playingId === item.id}
            onOpen={() => handleClick(item.id)}
            onTogglePreview={() => togglePreview(item)}
          />
        ))}

        {isLoading &&
          Array.from({ length: skeletonCount }, (_, index) => (
            <MapCardSkeleton key={'skeleton_' + index} />
          ))}
      </div>

      {!isLoading && !list.length && (
        <p className={styles.empty}>No maps match the filter.</p>
      )}
    </div>
  );
};

export default MapsList;
