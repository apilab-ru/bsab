import { configureStore } from '@reduxjs/toolkit';
import { filterReducer, type FilterState } from './filter/store';
import { filterQueryUpdater } from './filter/middleware';
import { createEpicMiddleware } from 'redux-observable';
import { mapsCountEpic, mapsLoadEpic } from './maps/epics';
import { mapsReducer, type MapsState } from './maps/store';
import { themeReducer, type ThemeState } from './theme/store';
import { userReducer, type UserState } from './user/store';
import thunkMiddleware from 'redux-thunk';

const epicMiddleware = createEpicMiddleware();

declare module 'react-redux' {
   interface DefaultRootState extends RootState {}
}

export interface RootState {
   filter: FilterState;
   maps: MapsState;
   theme: ThemeState;
   user: UserState;
}

export const AppStore = configureStore({
   reducer: {
      filter: filterReducer,
      maps: mapsReducer,
      theme: themeReducer,
      user: userReducer,
   },
   middleware: [thunkMiddleware, filterQueryUpdater, epicMiddleware],
});

// @ts-expect-error -- epic action types do not match the epic middleware types
epicMiddleware.run(mapsLoadEpic);

// @ts-expect-error -- epic action types do not match the epic middleware types
epicMiddleware.run(mapsCountEpic);
