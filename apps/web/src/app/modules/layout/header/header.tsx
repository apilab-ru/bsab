import { type FC, type ReactNode, useState } from 'react';
import styles from './header.module.scss';
import { Link, NavLink } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { type RootState } from '../../../store/store';
import { type UserState } from '../../../store/user/store';
import { ReactComponent as UserIcon } from '../../../../assets/icons/user.svg';
import Button from '@mui/material/Button';
import { Auth } from '../../user/auth/auth';
import ThemeToggle from '../theme-toggle/theme-toggle';

interface HeaderProps {
  children?: ReactNode;
}

const Header: FC<HeaderProps> = ({ children }) => {
  const { user } = useSelector<RootState, UserState>((state) => state.user);

  const [isAuthOpen, setAuthOpen] = useState(false);

  const login = () => setAuthOpen(true);
  const closeLogin = () => setAuthOpen(false);

  return (
    <header className={styles.header}>
      <Link className={styles.brand} to="/">
        <img className={styles.logo} src="/icon.svg" alt="" />
        Bsab Maps
      </Link>

      <div className={styles.content}>{children}</div>

      <div className={styles.actions}>
        <ThemeToggle />

        {user ? (
          <NavLink
            className={styles.profile}
            to="/profile"
            aria-label={user.name || 'Profile'}
          >
            <UserIcon width={20} height={20} aria-hidden="true" />
            <span className={styles.actionLabel}>{user.name || 'Profile'}</span>
          </NavLink>
        ) : (
          <Button
            className={styles.login}
            onClick={login}
            variant="outlined"
            aria-label="Log in"
          >
            <UserIcon width={20} height={20} aria-hidden="true" />
            <span className={styles.actionLabel}>Log in</span>
          </Button>
        )}
      </div>
      <Auth isOpened={isAuthOpen} handleClose={closeLogin} />
    </header>
  );
};

export default Header;
