import { createSlice } from '@reduxjs/toolkit';

import { OrderDirection, OrderField } from '@bsab/api/request/request';
import { type StorePayload } from '@shared/store/payload';
import { type SearchValue } from '@bsab/ui-kit/filter';

// https://redux-toolkit.js.org/usage/usage-guide

export const FILER_INIT_STATE = {
   values: [] as SearchValue[],
   orderField: OrderField.createdAt,
   orderDirection: OrderDirection.desc,
   /** The number of maps before the first visible map. It is undefined until the user scrolls. */
   offset: undefined as number | undefined,
   /** The number of maps before the first loaded map. */
   baseOffset: 0,
};

export type FilterState = typeof FILER_INIT_STATE;

/**
 * Starts the list again from the first map.
 */
function resetOffset(state: FilterState): void {
   state.offset = undefined;
   state.baseOffset = 0;
}

export const filterSlice = createSlice({
   name: 'filter',
   initialState: FILER_INIT_STATE,
   reducers: {
      add: (state, { payload }: StorePayload<SearchValue>) => {
         state.values.push(payload);
         resetOffset(state);
      },

      remove: (state, { payload }: StorePayload<number>) => {
         state.values.splice(payload, 1);
         resetOffset(state);
      },

      filterSetFromLocation: (
         state,
         { payload }: StorePayload<Partial<FilterState>>
      ) => {
         resetOffset(state);
         state.baseOffset = payload.offset || 0;

         Object.entries(payload).forEach(([key, value]) => {
            // @ts-expect-error -- dynamic key assignment on the store state
            state[key] = value;
         });
      },

      filterSet: (state, { payload }: StorePayload<Partial<FilterState>>) => {
         resetOffset(state);

         Object.entries(payload).forEach(([key, value]) => {
            // @ts-expect-error -- dynamic key assignment on the store state
            state[key] = value;
         });
      },

      setOffset: (state, { payload }: StorePayload<number>) => {
         state.offset = payload;
      },
   },
});

export const { add, remove, filterSet, setOffset, filterSetFromLocation } =
   filterSlice.actions;
export const filterReducer = filterSlice.reducer;
