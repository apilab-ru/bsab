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
      // @ts-expect-error -- state$ is not typed with RootState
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
      // @ts-expect-error -- withLatestFrom type does not match the untyped epic stream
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
            isMerge: payload.offset! > 1,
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
      // @ts-expect-error -- withLatestFrom type does not match the untyped epic stream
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
