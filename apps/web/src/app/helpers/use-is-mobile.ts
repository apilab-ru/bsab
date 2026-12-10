import useMediaQuery from '@mui/material/useMediaQuery';

/**
 * Tells if the mobile layout applies. The stylesheets use the same width.
 */
export function useIsMobile(): boolean {
   return useMediaQuery('(max-width: 600px)', { noSsr: true });
}
