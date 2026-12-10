import { type FC } from 'react';

const player = 'https://skystudioapps.com/bs-viewer/?noProxy=true&url=';

const playerById = 'https://allpoland.github.io/ArcViewer/?id=';

const regExpId = /^([0-9A-Za-z]+)$/;

interface MapPlayerFrameProps {
  sourceUrl: string | null | undefined;
  className?: string;
}

// v3 map 28579, 27d5b
// off editor 27a13

/**
 * Makes the player URL for a map ID or for the URL of a map file.
 */
function getPlayerUrl(source: string | null | undefined): string {
  if (!source) {
    return '';
  }

  return (regExpId.test(source) ? playerById : player) + source;
}

/**
 * Shows the 3D player of a map.
 */
export const MapPlayerFrame: FC<MapPlayerFrameProps> = ({
  sourceUrl,
  className,
}) => (
  <iframe
    className={className}
    title="Map preview"
    allow="autoplay; fullscreen"
    src={getPlayerUrl(sourceUrl)}
  />
);
