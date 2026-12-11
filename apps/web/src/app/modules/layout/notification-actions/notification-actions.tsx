import { type FC } from 'react';
import styles from './notification-actions.module.scss';
import CloseIcon from '@mui/icons-material/Close';
import { type NotificationLinkParam } from '../../../models/notification';

interface NotificationActionsProps {
  link?: NotificationLinkParam;
  onClose: () => void;
}

/**
 * Shows the optional link of a notification and the button that hides the notification.
 */
const NotificationActions: FC<NotificationActionsProps> = ({
  link,
  onClose,
}) => (
  <div className={styles.actions}>
    {link && (
      <a
        className={styles.link}
        href={link.url}
        target="_blank"
        rel="noreferrer"
      >
        {link.label}
      </a>
    )}
    <button
      className={styles.close}
      type="button"
      aria-label="Hide notification"
      onClick={onClose}
    >
      <CloseIcon fontSize="small" />
    </button>
  </div>
);

export default NotificationActions;
