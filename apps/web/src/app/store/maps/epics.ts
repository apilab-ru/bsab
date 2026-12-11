import {
   catchError,
   debounceTime,
   distinctUntilChanged,
   filter,
   from,
   map,
   type Observable,
   of,
   startWith,
   switchMap,
   withLatestFrom,
} from 'rxjs';
import {
   type MapsLoadPayload,
   setList,
   type SetMapsPayload,
   setTotal,
} from './store';
import { mapsApiService } from '../../services/maps-api-service';
import { MAPS_LIMIT } from '../../services/const';
import { type StateObservable } from 'redux-observable';
import { type RootState } from '../store';

/**
 * Emits the user data after the user is known.
 */
function selectUserData(state: StateObservable<RootState>) {
   return state.pipe(
      map((data) => data.user),
      filter((user) => user.user !== undefined)
   );
}

/**
 * Loads a page of maps for each `maps/load` action.
 */
export function mapsLoadEpic(
   action$: Observable<{ type: string; payload: MapsLoadPayload }>,
   state: StateObservable<RootState>
) {
   const userData$ = selectUserData(state);

   return action$.pipe(
      filter(({ type }) => type === 'maps/load'),
      debounceTime(100),
      map(({ payload }) => payload),
      withLatestFrom(userData$),
      switchMap(([payload, userData]) => {
         return mapsApiService
            .loadList(payload, userData.user?.token, userData.config?.localApi)
            .then((result) => {
               return { result, payload };
            });
      }),
      map(({ payload, result }) => {
         const list = result.list;

         const params: Partial<SetMapsPayload> = {};

         if (payload.strategy === 'future') {
            params.hasMore = list.length >= MAPS_LIMIT;
         }

         return setList({
            list,
            // The first page replaces the list. The next pages add maps to it.
            isMerge: (payload.offset || 0) !== state.value.filter.baseOffset,
            strategy: payload.strategy,
            ...params,
         });
      }),
      catchError(() => {
         const res = setList({
            list: [],
            isMerge: false,
            strategy: 'future',
         });

         return of(res);
      })
   );
}

/**
 * Loads the number of matching maps when the filter values or the user change.
 * Pagination does not load it again.
 */
export function mapsCountEpic(
   action$: Observable<{ type: string; payload: MapsLoadPayload }>,
   state: StateObservable<RootState>
) {
   const userData$ = selectUserData(state);

   return action$.pipe(
      filter(({ type }) => type === 'maps/load'),
      debounceTime(100),
      withLatestFrom(userData$),
      map(([{ payload }, userData]) => ({
         values: payload.values,
         token: userData.user?.token as string | undefined,
      })),
      distinctUntilChanged(
         (prev, next) => JSON.stringify(prev) === JSON.stringify(next)
      ),
      switchMap(({ values, token }) =>
         from(mapsApiService.loadCount(values, token)).pipe(
            map((total) => setTotal(total)),
            catchError(() => of(setTotal(null))),
            startWith(setTotal(null))
         )
      )
   );
}
