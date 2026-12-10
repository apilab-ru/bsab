import { createSlice } from '@reduxjs/toolkit';
import { type StorePayload } from '@shared/store/payload';
import { type ThemeMode } from '../../models/theme';
import { themeService } from '../../services/theme.service';

const initialState = {
   mode: themeService.load(),
};

export type ThemeState = typeof initialState;

export const themeSlice = createSlice({
   name: 'theme',
   initialState,
   reducers: {
      setTheme: (state, { payload }: StorePayload<ThemeMode>) => {
         state.mode = payload;
         themeService.setTheme(payload);
      },
   },
});

export const { setTheme } = themeSlice.actions;
export const themeReducer = themeSlice.reducer;
