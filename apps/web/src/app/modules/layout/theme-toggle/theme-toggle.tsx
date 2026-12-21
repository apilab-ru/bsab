import styles from './theme-toggle.module.scss';
import { ReactComponent as MoonIcon } from '../../../../assets/icons/moon.svg';
import { ReactComponent as SunIcon } from '../../../../assets/icons/sun.svg';
import IconButton from '@mui/material/IconButton';
import { useDispatch, useSelector } from 'react-redux';
import { ThemeMode } from '../../../models/theme';
import { type RootState } from '../../../store/store';
import { setTheme, type ThemeState } from '../../../store/theme/store';

/**
 * Changes between the light theme and the dark theme.
 */
export function ThemeToggle() {
  const dispatch = useDispatch();
  const { mode } = useSelector<RootState, ThemeState>((state) => state.theme);
  const isDark = mode === ThemeMode.dark;
  const nextMode = isDark ? ThemeMode.light : ThemeMode.dark;
  const label = `Switch to ${nextMode} theme`;

  return (
    <IconButton
      className={styles.toggle}
      aria-label={label}
      title={label}
      onClick={() => dispatch(setTheme(nextMode))}
    >
      {isDark ? (
        <MoonIcon width={20} height={20} aria-hidden="true" />
      ) : (
        <SunIcon width={20} height={20} aria-hidden="true" />
      )}
    </IconButton>
  );
}

export default ThemeToggle;
