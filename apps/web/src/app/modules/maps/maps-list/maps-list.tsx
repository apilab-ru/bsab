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
  changeOffset: (item: number) => void;
  offset?: number;
}

const FIRST_LOAD_SKELETONS = 12;
const NEXT_LOAD_SKELETONS = 4;

/**
 * Calculates the number of the first visible map. Uses the average row height, because long content makes a card higher.
 */
function getCurrentItem(scroller: HTMLElement, listLength: number): number {
  const grid = scroller.firstElementChild;
  const firstCard = grid?.children[0] as HTMLElement | undefined;
  const lastCard = grid?.children[listLength - 1] as HTMLElement | undefined;

  if (!grid || !firstCard || !lastCard) return 1;

  const { gridTemplateColumns, rowGap } = getComputedStyle(grid);
  const columnCount = gridTemplateColumns.split(' ').length;
  const rowCount = Math.ceil(listLength / columnCount);
  const listHeight =
    lastCard.offsetTop + lastCard.offsetHeight - firstCard.offsetTop;
  const rowHeight = (listHeight + parseFloat(rowGap)) / rowCount;

  return Math.ceil(scroller.scrollTop / rowHeight) * columnCount + 1;
}

const MapsList: FC<MapsListProps> = ({
  list,
  handleClick,
  togglePreview,
  showed,
  isLoading,
  playingId,
  changeOffset,
  offset,
}) => {
  const isMobile = useIsMobile();
  const listInnerRef = useRef<HTMLDivElement>(null);
  const skeletonCount = list.length
    ? NEXT_LOAD_SKELETONS
    : FIRST_LOAD_SKELETONS;

  const updateOffset = debounce((scroller: HTMLElement) => {
    const currentItem = getCurrentItem(scroller, list.length);

    if (offset !== currentItem) {
      changeOffset(currentItem);
    }
  }, 15);

  useEffect(() => {
    if (offset === 0 && listInnerRef.current) {
      listInnerRef.current.scrollTop = 0;
    }
  });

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
