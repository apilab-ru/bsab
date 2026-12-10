import styles from './maps-toolbar.module.scss';
import { type FC, type ReactNode } from 'react';
import { useSelector } from 'react-redux';
import { type RootState } from '../../../store/store';
import { type MapsState } from '../../../store/maps/store';

interface MapsToolbarProps {
  children?: ReactNode;
}

/**
 * Shows the number of viewed maps and the number of maps that match the filter.
 */
export const MapsToolbar: FC<MapsToolbarProps> = ({ children }) => {
  const { total, showed } = useSelector<RootState, MapsState>(
    (state) => state.maps
  );

  return (
    <div className={styles.toolbar}>
      {children}
      <span className={styles.viewed}>{showed.length} viewed</span>
      {total !== null && (
        <span className={styles.total}>
          {total.toLocaleString('en-US')} {total === 1 ? 'map' : 'maps'}
        </span>
      )}
    </div>
  );
};

export default MapsToolbar;
