import { type FC, type ReactNode, useMemo } from 'react';
import { createTheme, ThemeProvider } from '@mui/material/styles';
import { useSelector } from 'react-redux';
import { ThemeMode } from '../../../models/theme';
import { type RootState } from '../../../store/store';
import { type ThemeState } from '../../../store/theme/store';

interface AppThemeProps {
  children: ReactNode;
}

// MUI calculates color variants, so it needs values and not CSS variables.
// Keep them the same as the tokens in styles/theme.scss.
const PALETTES = {
  [ThemeMode.light]: {
    primary: { main: '#5b48c9' },
    background: { default: '#f4f3fa', paper: '#fff' },
    text: { primary: '#1e1b33', secondary: '#4a4566' },
    divider: '#e4e1f0',
  },
  [ThemeMode.dark]: {
    primary: { main: '#b9a8ff' },
    background: { default: '#12102a', paper: '#1b1838' },
    text: { primary: '#edebfa', secondary: '#d5d1ec' },
    divider: '#2e2a55',
  },
};

/**
 * Gives the selected theme to the MUI components.
 */
const AppTheme: FC<AppThemeProps> = ({ children }) => {
  const { mode } = useSelector<RootState, ThemeState>((state) => state.theme);
  const theme = useMemo(
    () =>
      createTheme({
        palette: { mode, ...PALETTES[mode] },
        typography: { fontFamily: 'inherit' },
        components: {
          MuiPaper: { styleOverrides: { root: { backgroundImage: 'none' } } },
        },
      }),
    [mode]
  );

  return <ThemeProvider theme={theme}>{children}</ThemeProvider>;
};

export default AppTheme;
