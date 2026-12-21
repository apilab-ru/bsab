import { type FilterState } from '../store/filter/store';
import { prepareFilterRequest } from '../models/search';
import { environment } from '../../environments/environment';
import { type MapDetail, type MapDetailRaw } from '@bsab/api/map/map-detail';
import { MAPS_LIMIT } from './const';
import axios from 'axios';
import { type CountResponse, type PageResponse } from '@bsab/api/map/page';
import { type SearchValue } from '@bsab/ui-kit/filter';

class MapsApiService {
   constructor(private api: string) {}

   loadList(
      filter: FilterState,
      userToken?: string,
      localApi?: string
   ): Promise<PageResponse<MapDetail>> {
      const params = this.convertParams({
         limit: MAPS_LIMIT,
         offset: filter.offset || 0,
         ...prepareFilterRequest(filter.values),
         orderField: filter.orderField,
         orderDirection: filter.orderDirection,
      });

      return fetch(this.api + '/maps/list?' + params, {
         headers: this.authHeaders(userToken),
      })
         .then((res) => res.json())
         .then((res: PageResponse<MapDetailRaw>) => ({
            ...res,
            list: res.list.map((item) => ({
               ...item,
               downloadURL: this.buildFileUrl(
                  item.originalDownloadURL,
                  item.downloadURL,
                  localApi
               ),
               coverURL: this.buildFileUrl(
                  item.originalCoverURL,
                  item.coverURL,
                  localApi
               ),
               soundURL: this.buildFileUrl(
                  item.originalSoundURL,
                  item.soundURL,
                  localApi
               ),
            })),
         }));
   }

   loadCount(values: SearchValue[], userToken?: string): Promise<number> {
      const params = this.convertParams(prepareFilterRequest(values));

      return fetch(this.api + '/maps/count?' + params, {
         headers: this.authHeaders(userToken),
      })
         .then((res) => {
            if (!res.ok) {
               throw new Error('Count request failed: ' + res.status);
            }

            return res.json();
         })
         .then((res: CountResponse) => res.total);
   }

   markAsShowed(id: string, userToken: string): Promise<void> {
      return fetch(this.api + '/maps/showed', {
         method: 'POST',
         body: JSON.stringify({ id }),
         headers: {
            'Content-Type': 'application/json',
            Authorization: 'Bearer ' + userToken,
         },
      }).then((res) => res.json());
   }

   markAsNotWorking(id: string): Promise<void> {
      return axios
         .post(this.api + '/maps/not-work', { id })
         .then((res) => res.data);
   }

   markAsShowedList(ids: string[], userToken: string): Promise<void> {
      return fetch(this.api + '/maps/showed-list', {
         method: 'POST',
         body: JSON.stringify({ ids }),
         headers: {
            'Content-Type': 'application/json',
            Authorization: 'Bearer ' + userToken,
         },
      }).then((res) => {
         if (!res.ok) {
            throw new Error('Import request failed: ' + res.status);
         }
      });
   }

   private authHeaders(userToken?: string): Record<string, string> {
      return userToken ? { Authorization: 'Bearer ' + userToken } : {};
   }

   private buildFileUrl(
      originalUrl: string,
      localUrl: string,
      localApi?: string
   ): string {
      if (localApi) {
         return this.fileProxy(localUrl, localApi);
      }

      return originalUrl;
   }

   private fileProxy(file: string, localApi: string): string {
      return localApi + '/proxy/file?file=' + file;
   }

   private convertParams(params: object): string {
      const preparedObject = Object.entries(params)
         .filter(([_key, value]) => !!value)
         .reduce(
            (req, [key, value]) => ({
               ...req,
               [key]: typeof value === 'object' ? JSON.stringify(value) : value,
            }),
            {}
         );

      return new URLSearchParams(preparedObject).toString();
   }
}

export const mapsApiService = new MapsApiService(environment.api);
