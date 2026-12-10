import { ThemeMode } from '../models/theme';

// The inline script in index.html reads the same key.
const KEY_STORE_THEME = 'bsabTheme';

class ThemeService {
   /**
    * Returns the theme that the inline script in index.html selected.
    */
   load(): ThemeMode {
      return document.documentElement.dataset.theme === ThemeMode.dark
         ? ThemeMode.dark
         : ThemeMode.light;
   }

   /**
    * Applies the theme to the document and keeps it for the next visit.
    */
   setTheme(mode: ThemeMode): void {
      document.documentElement.dataset.theme = mode;

      try {
         localStorage.setItem(KEY_STORE_THEME, mode);
      } catch {
         // The storage is not available. The theme applies until the reload.
      }
   }
}

export const themeService = new ThemeService();
