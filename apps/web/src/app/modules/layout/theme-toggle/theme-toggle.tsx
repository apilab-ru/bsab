import styles from './theme-toggle.module.scss';
import DarkModeIcon from '@mui/icons-material/DarkMode';
import LightModeIcon from '@mui/icons-material/LightMode';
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
        <DarkModeIcon fontSize="small" />
      ) : (
        <LightModeIcon fontSize="small" />
      )}
    </IconButton>
  );
}

export default ThemeToggle;
