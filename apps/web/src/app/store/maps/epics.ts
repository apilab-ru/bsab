import {
   catchError,
   debounceTime,
   filter,
   map,
   type Observable,
   of,
   switchMap,
   withLatestFrom,
} from 'rxjs';
import { type MapsLoadPayload, setList, type SetMapsPayload } from './store';
import { mapsApiService } from '../../services/maps-api-service';
import { MAPS_LIMIT } from '../../services/const';
import { type StateObservable } from 'redux-observable';
import { type RootState } from '../store';

export function mapsLoadEpic(
   action$: Observable<{ type: string; payload: MapsLoadPayload }>,
   state: StateObservable<RootState>
) {
   const userData$ = state.pipe(
      // @ts-expect-error -- state$ is not typed with RootState
      map((data) => data.user),
      filter((user) => user.user !== undefined)
   );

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
            total: result.total,
            ...params,
         });
      }),
      catchError(() => {
         const res = setList({
            list: [],
            isMerge: false,
            strategy: 'future',
            total: 0,
         });

         return of(res);
      })
   );
}
