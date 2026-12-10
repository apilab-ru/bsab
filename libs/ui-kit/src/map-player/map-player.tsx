import { type FC, type ReactNode } from 'react';
import { Dialog, IconButton } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import { MapPlayerFrame } from './map-player-frame/map-player-frame';
import './map-player.scss';

interface MapPlayerProps {
  isOpened: boolean;
  sourceUrl: string | null | undefined;
  handleClose: () => void;
  children?: ReactNode;
}

export const MapPlayer: FC<MapPlayerProps> = ({
  isOpened,
  handleClose,
  sourceUrl,
  children,
}) => {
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
        <MapPlayerFrame className="mapPlayerFrame" sourceUrl={sourceUrl} />
        {children}
      </div>
    </Dialog>
  );
};
