import { type FC } from 'react';
import axios from 'axios';
import styles from './map-dialog.module.scss';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import ArrowBackIcon from '@mui/icons-material/ArrowBackIosNew';
import BoltIcon from '@mui/icons-material/BoltOutlined';
import CalendarTodayIcon from '@mui/icons-material/CalendarTodayOutlined';
import CloseIcon from '@mui/icons-material/Close';
import CopyIcon from '@mui/icons-material/ContentCopy';
import DownloadIcon from '@mui/icons-material/FileDownloadOutlined';
import GraphicEqIcon from '@mui/icons-material/GraphicEq';
import PlaylistAddIcon from '@mui/icons-material/PlaylistAdd';
import ScreenRotationIcon from '@mui/icons-material/ScreenRotation';
import ShareIcon from '@mui/icons-material/IosShare';
import Dialog from '@mui/material/Dialog';
import useMediaQuery from '@mui/material/useMediaQuery';
import { format, parseISO } from 'date-fns';
import { type MapDetail } from '@bsab/api/map/map-detail';
import { formatDuration } from '@bsab/ui-kit/date-utils/duration';
import { MapPlayerFrame } from '@bsab/ui-kit/map-player';
import { waitAppLaunch } from '../../../helpers/wait-app-launch';
import { type NotificationParam } from '../../../models/notification';
import { localApiService } from '../../../services/local-api.service';
import { useAppDispatch } from '../../../store';
import { addNotification } from '../../../store/user/store';
import MapDescription from '../map-description/map-description';
import MapDifficulties from '../map-difficulties/map-difficulties';
import Tags from '../tags/tags';

interface MapDialogProps {
  item: MapDetail;
  onClose: () => void;
}

// The stylesheet uses the same queries.
const COMPACT_QUERY =
  '(max-width: 900px), (max-height: 500px) and (orientation: landscape)';
const BEAT_SAVER_MAP_URL = 'https://beatsaver.com/maps/';
const BS_MANAGER_URL = 'https://github.com/Zagrios/bs-manager';
const LOCAL_API_URL =
  'https://github.com/apilab-ru/bsab/tree/master/apps/local-api';

/**
 * Shows the 3D player of a map with the map data and the actions.
 */
const MapDialog: FC<MapDialogProps> = ({ item, onClose }) => {
  const dispatch = useAppDispatch();
  const isCompact = useMediaQuery(COMPACT_QUERY, { noSsr: true });

  const title = [item.songName, item.songSubName].filter(Boolean).join(' ');
  const request = '!bsr ' + item.id;
  const description = item.description?.trim();

  const notify = (message: string, type: NotificationParam['type']) =>
    dispatch(addNotification({ message, type }));

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      notify('Copied: ' + text, 'success');
    } catch {
      notify('Cannot copy: ' + text, 'error');
    }
  };

  const share = async () => {
    const url = BEAT_SAVER_MAP_URL + item.id;

    if (!navigator.share) {
      await copy(url);

      return;
    }

    try {
      await navigator.share({ title, url });
    } catch {
      // The user closed the share menu.
    }
  };

  const addToPlaylist = async () => {
    try {
      await localApiService.addSongToPlaylist(item.id);
      notify('Added to the playlist', 'success');
    } catch (error) {
      if (axios.isAxiosError(error) && error.response) {
        notify('Cannot add to the playlist', 'error');

        return;
      }

      // The local application did not answer.
      dispatch(
        addNotification({
          message:
            'Cannot add to the playlist. You need to install and start the BSAB Local app.',
          type: 'error',
          link: { url: LOCAL_API_URL, label: 'Get BSAB Local' },
        })
      );
    }
  };

  const checkInstall = async () => {
    if (await waitAppLaunch()) return;

    dispatch(
      addNotification({
        message:
          'No app opened to install the map. Install BS Manager and turn on OneClick installations in its settings.',
        type: 'warning',
        link: { url: BS_MANAGER_URL, label: 'Get BS Manager' },
      })
    );
  };

  const requestInfo = (
    <div className={styles.facts}>
      <button
        className={styles.request}
        type="button"
        title="Copy the request"
        onClick={() => copy(request)}
      >
        {request}
        <CopyIcon fontSize="inherit" />
      </button>
      <span className={styles.fact}>
        <CalendarTodayIcon fontSize="inherit" />
        {format(parseISO(item.createdAt), 'MMM d, yyyy · HH:mm')}
      </span>
    </div>
  );

  const mapInfo = (
    <div className={styles.facts}>
      <span className={styles.fact}>
        <GraphicEqIcon fontSize="inherit" />
        <span>
          <b className={styles.bpm}>{Math.round(item.bpm * 100) / 100}</b> BPM
        </span>
      </span>
      <span className={styles.fact}>
        <AccessTimeIcon fontSize="inherit" />
        {formatDuration(item.duration)}
      </span>
      <MapDifficulties details={item.difsDetails} />
    </div>
  );

  const actions = (
    <div className={styles.actions}>
      <button
        className={styles.action + ' ' + styles.playlist}
        type="button"
        aria-label="Add to playlist"
        onClick={addToPlaylist}
      >
        <PlaylistAddIcon fontSize="small" />
        {!isCompact && 'Playlist'}
      </button>
      <a
        className={styles.action}
        href={item.downloadURL}
        aria-label="Download"
      >
        <DownloadIcon fontSize="small" />
        {!isCompact && 'Download'}
      </a>
      <a
        className={styles.action + ' ' + styles.install}
        href={'beatsaver://' + item.id}
        onClick={checkInstall}
      >
        <BoltIcon fontSize="small" />
        Install in game
      </a>
    </div>
  );

  return (
    <Dialog
      open
      maxWidth={false}
      fullScreen={isCompact}
      classes={{ paper: styles.paper }}
      aria-labelledby="map-dialog-title"
      onClose={onClose}
    >
      <header className={styles.header}>
        {isCompact ? (
          <button
            className={styles.iconButton + ' ' + styles.back}
            type="button"
            aria-label="Close"
            onClick={onClose}
          >
            <ArrowBackIcon fontSize="small" />
          </button>
        ) : (
          <img className={styles.cover} src={item.coverURL} alt="" />
        )}

        <div className={styles.name}>
          <h2 className={styles.title} id="map-dialog-title" title={title}>
            {title}
          </h2>
          <div className={styles.authors}>
            <span className={styles.artist}>{item.songAuthorName || '—'}</span>
            {item.author && ' · mapped by ' + item.author}
          </div>
        </div>

        {!isCompact && requestInfo}

        {isCompact ? (
          <button
            className={styles.iconButton + ' ' + styles.share}
            type="button"
            aria-label="Share"
            onClick={share}
          >
            <ShareIcon fontSize="small" />
          </button>
        ) : (
          <button
            className={styles.iconButton + ' ' + styles.close}
            type="button"
            aria-label="Close"
            onClick={onClose}
          >
            <CloseIcon fontSize="small" />
          </button>
        )}
      </header>

      <div className={styles.stage}>
        <MapPlayerFrame className={styles.player} sourceUrl={item.id} />
      </div>

      {isCompact ? (
        <>
          <div className={styles.details}>
            <div className={styles.hint}>
              <ScreenRotationIcon fontSize="inherit" />
              Turn your phone for a full-screen preview
            </div>

            {requestInfo}
            {mapInfo}
            {!!item.tags?.length && <Tags tags={item.tags} />}

            {description && (
              <section className={styles.description}>
                <h3 className={styles.descriptionTitle}>Map description</h3>
                <MapDescription description={description} isCollapsible />
              </section>
            )}
          </div>

          <footer className={styles.footer}>{actions}</footer>
        </>
      ) : (
        <>
          <div className={styles.bar}>{mapInfo}</div>

          <aside className={styles.panel}>
            <div className={styles.panelContent}>
              <div className={styles.panelScroll}>
                {!!item.tags?.length && (
                  <section className={styles.section}>
                    <h3 className={styles.sectionTitle}>Tags</h3>
                    <Tags tags={item.tags} />
                  </section>
                )}

                {description && (
                  <section className={styles.section}>
                    <h3 className={styles.sectionTitle}>Description</h3>
                    <MapDescription description={description} />
                  </section>
                )}
              </div>

              {actions}
            </div>
          </aside>
        </>
      )}
    </Dialog>
  );
};

export default MapDialog;
