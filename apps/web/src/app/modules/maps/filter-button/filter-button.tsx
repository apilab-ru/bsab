import { type ElementType, type FC, type ReactNode, useState } from 'react';
import styles from './filter-button.module.scss';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import Popover from '@mui/material/Popover';

interface FilterButtonProps {
  name: string;
  icon: ElementType;
  /** The number of active filters in the popover. */
  count: number;
  /** Renders the content of the popover. */
  children: (close: () => void) => ReactNode;
}

/**
 * Opens a popover with filter controls.
 */
const FilterButton: FC<FilterButtonProps> = ({
  name,
  icon: Icon,
  count,
  children,
}) => {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const close = () => setAnchor(null);

  return (
    <>
      <button
        className={styles.button}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={!!anchor}
        data-active={count > 0}
        onClick={(event) => setAnchor(event.currentTarget)}
      >
        <Icon className={styles.icon} />
        {name}
        {count > 0 && <span className={styles.count}>{count}</span>}
        <KeyboardArrowDownIcon className={styles.arrow} />
      </button>

      <Popover
        open={!!anchor}
        anchorEl={anchor}
        onClose={close}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        classes={{ paper: styles.popover }}
        slotProps={{
          paper: { role: 'dialog', 'aria-label': `${name} filter` },
        }}
      >
        {children(close)}
      </Popover>
    </>
  );
};

export default FilterButton;
