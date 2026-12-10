import { type FC, type ReactNode, useState } from 'react';
import styles from './hidden-tags.module.scss';
import ClickAwayListener from '@mui/material/ClickAwayListener';
import Tooltip from '@mui/material/Tooltip';

interface HiddenTagsProps {
  count: number;
  isShortLabel: boolean;
  children: ReactNode;
}

/**
 * Shows the number of hidden tags. A tooltip with the tags opens on hover, focus or click.
 */
const HiddenTags: FC<HiddenTagsProps> = ({ count, isShortLabel, children }) => {
  const [isOpen, setOpen] = useState(false);

  return (
    <ClickAwayListener onClickAway={() => setOpen(false)}>
      {/* Events of the tooltip bubble to this element, so a tap on a tag is not outside. */}
      <span className={styles.wrapper}>
        <Tooltip
          arrow
          describeChild
          disableTouchListener
          open={isOpen}
          onOpen={() => setOpen(true)}
          onClose={() => setOpen(false)}
          classes={{ tooltip: styles.tooltip, arrow: styles.arrow }}
          title={<div className={styles.list}>{children}</div>}
        >
          <button
            className={styles.more}
            type="button"
            aria-expanded={isOpen}
            onClick={() => setOpen(true)}
          >
            +{count}
            {!isShortLabel && ' more'}
          </button>
        </Tooltip>
      </span>
    </ClickAwayListener>
  );
};

export default HiddenTags;
