import { type FC, type ReactNode } from 'react';
import { Dialog, IconButton } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import './map-player.scss';

const player = 'https://skystudioapps.com/bs-viewer/?noProxy=true&url=';

const playerById = 'https://allpoland.github.io/ArcViewer/?id=';

const regExpId = /^([0-9A-Za-z]+)$/;

interface MapPlayerProps {
  isOpened: boolean;
  sourceUrl: string | null | undefined;
  handleClose: () => void;
  children?: ReactNode;
}

// v3 map 28579, 27d5b
// off editor 27a13

export const MapPlayer: FC<MapPlayerProps> = ({
  isOpened,
  handleClose,
  sourceUrl,
  children,
}) => {
  const getLink = (openedId: string | null | undefined) => {
    if (!openedId) {
      return '';
    }

    if (regExpId.test(sourceUrl!)) {
      return playerById + openedId;
    }

    return player + sourceUrl;
  };

  return (
    <Dialog
      classes={{ paper: 'mapPlayerPaper' }}
      onClose={handleClose}
      open={isOpened}
      maxWidth={false}
    >
      <IconButton
        className="mapPlayerClose"
        aria-label="Close"
        onClick={handleClose}
      >
        <CloseIcon />
      </IconButton>
      <div className="mapPlayerContent">
        <iframe
          className="mapPlayerFrame"
          title="Map preview"
          src={getLink(sourceUrl)}
        />
        {children}
      </div>
    </Dialog>
  );
};
