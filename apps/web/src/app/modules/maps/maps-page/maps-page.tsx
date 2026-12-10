import { type FC, type ReactNode, useEffect } from 'react';
import styles from './maps-page.module.scss';
import { useSelector } from 'react-redux';
import MapsList from '../maps-list/maps-list';
import MapsToolbar from '../maps-toolbar/maps-toolbar';
import { useAudioPreview } from './use-audio-preview';
import { type RootState } from '../../../store/store';
import { type MapsState, setOpened } from '../../../store/maps/store';
import { MapPlayer } from '@bsab/ui-kit/map-player';
import MapDetails from '../map-details/map-details';
import { type FilterState, setOffset } from '../../../store/filter/store';
import { mapMarkShowed } from '../../../store/maps/middlewares';
import { addNotification } from '../../../store/user/store';
import { useAppDispatch } from '../../../store';

interface MapsPageProps {
  orderControl?: ReactNode;
}

const MapsPage: FC<MapsPageProps> = ({ orderControl }) => {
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

  const changeOffset = (item: number) => {
    dispatch(setOffset(item + baseOffset));
  };

  return (
    <div className={styles.page}>
      <MapsToolbar>{orderControl}</MapsToolbar>

      <MapsList
        list={list}
        showed={showed}
        isLoading={isLoading}
        playingId={playingId}
        handleClick={(id) => openMap(id)}
        togglePreview={(item) => toggle(item.id, item.soundURL)}
        offset={offset}
        changeOffset={changeOffset}
      />

      <MapPlayer
        isOpened={!!openedId}
        handleClose={closeMap}
        sourceUrl={openedItem?.id || null}
      >
        {!openedItem ? '' : <MapDetails item={openedItem} />}
      </MapPlayer>
    </div>
  );
};

export default MapsPage;
