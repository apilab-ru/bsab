import { type FC, type ReactNode, useEffect } from 'react';
import styles from './maps-page.module.scss';
import { useSelector } from 'react-redux';
import MapsList from '../maps-list/maps-list';
import MapsToolbar from '../maps-toolbar/maps-toolbar';
import { useAudioPreview } from './use-audio-preview';
import { type RootState } from '../../../store/store';
import { type MapsState, setOpened } from '../../../store/maps/store';
import MapDialog from '../map-dialog/map-dialog';
import { type FilterState, setOffset } from '../../../store/filter/store';
import { mapMarkShowed } from '../../../store/maps/middlewares';
import { addNotification } from '../../../store/user/store';
import { useAppDispatch } from '../../../store';

interface MapsPageProps {
  orderControl: ReactNode;
  filterButtons: ReactNode;
  /** The value is false when no filter is active. */
  filterChips: ReactNode;
}

const MapsPage: FC<MapsPageProps> = ({
  orderControl,
  filterButtons,
  filterChips,
}) => {
  const dispatch = useAppDispatch();
  const { list, openedId, showed, isLoading } = useSelector<
    RootState,
    MapsState
  >((state) => state.maps);
  const { offset, baseOffset } = useSelector<RootState, FilterState>(
    (state) => state.filter
  );
  const openedItem = list?.find((it) => it.id === openedId) || null;

  const { playingId, toggle, stop } = useAudioPreview(() =>
    dispatch(
      addNotification({ message: 'Cannot play the preview', type: 'error' })
    )
  );
  const isPlayingListed = list.some((it) => it.id === playingId);

  useEffect(() => {
    if (playingId && !isPlayingListed) stop();
  }, [playingId, isPlayingListed, stop]);

  const closeMap = () => {
    dispatch(setOpened(null));
  };

  const openMap = (id: string) => {
    stop();
    dispatch(setOpened(id));
    dispatch(mapMarkShowed(id));
  };

  const changeVisibleIndex = (index: number) => {
    const nextOffset = baseOffset + index;

    if (nextOffset !== offset) dispatch(setOffset(nextOffset));
  };

  return (
    <div className={styles.page} data-has-chips={!!filterChips}>
      <MapsToolbar
        orderControl={orderControl}
        filterButtons={filterButtons}
        filterChips={filterChips}
      />

      <MapsList
        list={list}
        showed={showed}
        isLoading={isLoading}
        playingId={playingId}
        handleClick={(id) => openMap(id)}
        togglePreview={(item) => toggle(item.id, item.soundURL)}
        offset={offset}
        changeVisibleIndex={changeVisibleIndex}
      />

      {openedItem && <MapDialog item={openedItem} onClose={closeMap} />}
    </div>
  );
};

export default MapsPage;
