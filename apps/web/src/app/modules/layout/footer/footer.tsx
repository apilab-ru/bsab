import styles from './footer.module.scss';
import { useSnackbar } from 'notistack';
import { useSelector } from 'react-redux';
import { type RootState } from '../../../store/store';
import { removeNotifications, type UserState } from '../../../store/user/store';
import { useAppDispatch } from '../../../store';
import { type MapsState } from '../../../store/maps/store';
import ProgressLoader from '@bsab/ui-kit/progress-loader/progress-loader';

export function Footer() {
  const { enqueueSnackbar } = useSnackbar();
  const dispatch = useAppDispatch();
  const { notifications } = useSelector<RootState, UserState>(
    (state) => state.user
  );
  const { isLoading } = useSelector<RootState, MapsState>(
    (state) => state.maps
  );

  if (notifications.length) {
    notifications.forEach((notification) => {
      enqueueSnackbar({
        ...notification,
        variant: notification.type,
      });
    });

    dispatch(removeNotifications(notifications.map((item) => item.id)));
  }

  return (
    <div className={styles.footer}>
      {isLoading && <ProgressLoader className={styles.footerLoader} />}
    </div>
  );
}

export default Footer;
