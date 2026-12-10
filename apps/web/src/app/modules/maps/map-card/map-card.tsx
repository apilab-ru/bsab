import { type FC } from 'react';
import styles from './map-card.module.scss';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import CalendarTodayIcon from '@mui/icons-material/CalendarTodayOutlined';
import DownloadIcon from '@mui/icons-material/FileDownloadOutlined';
import GraphicEqIcon from '@mui/icons-material/GraphicEq';
import PauseIcon from '@mui/icons-material/Pause';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import IconButton from '@mui/material/IconButton';
import { format, isThisYear, parseISO } from 'date-fns';
import { type MapDetail } from '@bsab/api/map/map-detail';
import { formatDuration } from '@bsab/ui-kit/date-utils/duration';
import { hashCodeNumber } from '@shared/string/hash-code';
import MapDifficulties from '../map-difficulties/map-difficulties';
import Tags from '../tags/tags';

interface MapCardProps {
  item: MapDetail;
  isShowed: boolean;
  isMobile: boolean;
  isPlaying: boolean;
  onOpen: () => void;
  onTogglePreview: () => void;
}

const COVER_COLORS = [
  '#14532d',
  '#7a1a1f',
  '#6b2145',
  '#8a3a10',
  '#2e2a6e',
  '#1e3560',
  '#1e448f',
];

/**
 * Formats the date of a map. The short format hides the current year.
 */
function formatDate(value: string, isShort: boolean): string {
  const date = parseISO(value);

  return format(date, isShort && isThisYear(date) ? 'MMM d' : 'MMM d, yyyy');
}

/**
 * Shows a map in the list. The title button covers the card, so a click on the card opens the map.
 */
const MapCard: FC<MapCardProps> = ({
  item,
  isShowed,
  isMobile,
  isPlaying,
  onOpen,
  onTogglePreview,
}) => {
  const title = [item.songName, item.songSubName].filter(Boolean).join(' ');
  const score = item.stats
    ? (item.stats.score * 100).toFixed(isMobile ? 1 : 2) + '%'
    : null;
  const coverColor =
    COVER_COLORS[Math.abs(hashCodeNumber(item.id)) % COVER_COLORS.length];

  return (
    <article className={styles.card} data-showed={isShowed}>
      <div className={styles.media}>
        <div className={styles.cover} style={{ background: coverColor }}>
          {title.slice(0, 2).toUpperCase()}
          <img
            className={styles.image}
            loading="lazy"
            src={item.coverURL}
            alt=""
          />
        </div>

        {score && (
          <div className={styles.rating} title="Rating">
            <span className={styles.ratingUp} style={{ width: score }} />
            <span className={styles.ratingValue}>{score}</span>
          </div>
        )}

        <button
          className={styles.preview}
          type="button"
          aria-label={(isPlaying ? 'Stop preview: ' : 'Play preview: ') + title}
          onClick={onTogglePreview}
        >
          {isPlaying ? (
            <PauseIcon fontSize="inherit" />
          ) : (
            <PlayArrowIcon fontSize="inherit" />
          )}
        </button>
      </div>

      <div className={styles.info}>
        <button
          className={styles.title}
          type="button"
          title={title}
          onClick={onOpen}
        >
          {title}
        </button>

        <div className={styles.meta}>
          <span className={styles.artist} title={item.songAuthorName}>
            {item.songAuthorName || '—'}
          </span>
          {item.createdAt && (
            <span className={styles.metaItem} data-type="date">
              <CalendarTodayIcon fontSize="inherit" />
              {formatDate(item.createdAt, isMobile)}
            </span>
          )}
          <span className={styles.metaItem}>
            <AccessTimeIcon fontSize="inherit" />
            {formatDuration(item.duration)}
          </span>
          {!!item.bpm && (
            <span className={styles.metaItem} data-type="bpm">
              <GraphicEqIcon fontSize="inherit" />
              {Math.round(item.bpm * 100) / 100} BPM
            </span>
          )}
        </div>

        <div className={styles.labels}>
          <MapDifficulties
            className={styles.difficulties}
            details={item.difsDetails}
          />

          {!!item.tags?.length && (
            <div className={styles.tags}>
              <Tags tags={item.tags} isSingleLine isShortLabel={isMobile} />
            </div>
          )}
        </div>
      </div>

      <IconButton
        className={styles.download}
        href={item.downloadURL}
        aria-label={'Download: ' + title}
        title="Download"
      >
        <DownloadIcon fontSize="small" />
      </IconButton>
    </article>
  );
};

export default MapCard;
