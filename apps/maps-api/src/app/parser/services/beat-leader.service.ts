import { Injectable } from '@nestjs/common';
import {
   BeatLeaderItem,
   BeatLeaderResponse,
   BeatLeaderResponseItem,
} from '../interfaces/beat-leader';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom, from, map, Observable, of, switchMap } from 'rxjs';
import { OrderDirection } from '@bsab/api/request/request';
import { MapsService } from '@bsab/shared/maps';
import { In } from 'typeorm';
import { MapEntity } from '@bsab/shared/maps/entites/mapEntity';

// Documentation https://api.beatleader.xyz/swagger/index.html

/** The result of a BeatLeader update for one map. */
export interface BeatLeaderUpdate {
   id: string;
   blRankedDate: Date | null;
}

@Injectable()
export class BeatLeaderService {
   private readonly api = 'https://api.beatleader.xyz/';
   private readonly limit = 1000;
   private readonly loadMore = true;

   constructor(
      private httpService: HttpService,
      private mapsService: MapsService
   ) {}

   /**
    * Loads the ranked maps from BeatLeader and saves the ranked flag and date.
    * Without `full`, it loads only the maps after the last known ranked date.
    */
   updateBeatLeaders(full = false): Observable<BeatLeaderUpdate[]> {
      const lastDate$ = full
         ? of(0)
         : from(
              this.mapsService
                 .loadList({
                    blRanked: 'true',
                    orderField: 'blRankedDate',
                    orderDirection: OrderDirection.desc,
                    limit: 1,
                    offset: 0,
                 })
                 .then(({ list }) => this.getTime(list?.[0]))
           );

      return lastDate$.pipe(
         switchMap((lastDate) => this.loadPage(1, lastDate)),
         switchMap(async (list) => {
            if (!list.length) {
               return [];
            }

            const rankedMap: Record<string, BeatLeaderItem> = {};

            list.forEach((item) => {
               rankedMap[item.id] = item;
            });

            const source = await this.mapsService.loadSource({
               select: { id: true },
               where: {
                  id: In(Object.keys(rankedMap)),
               },
            });

            const result = source.map((item) => ({
               id: item.id,
               blRankedDate: rankedMap[item.id].rankedDate,
            }));

            await firstValueFrom(
               this.mapsService.updateFields(
                  result.map((item) => ({ ...item, blRanked: true }))
               )
            );

            return result;
         })
      );
   }

   private getTime(item?: MapEntity): number {
      if (!item?.blRankedDate) {
         return 0;
      }

      return Math.floor(item.blRankedDate.getTime() / 1000);
   }

   private loadPage(
      page: number,
      dateFrom: number
   ): Observable<BeatLeaderItem[]> {
      return this.httpService
         .get<BeatLeaderResponse>(this.api + 'leaderboards', {
            params: {
               page,
               count: this.limit,
               type: 'ranked',
               order: 'asc',
               sortBy: 'timestamp',
               ...(dateFrom ? { date_from: dateFrom } : {}),
            },
            headers: {
               'Accept-Encoding': 'gzip,deflate,compress',
            },
         })
         .pipe(
            switchMap(({ data }) => {
               const list = data.data.map((item) => this.mapResponseItem(item));
               const { metadata } = data;

               if (
                  metadata.total > page * metadata.itemsPerPage &&
                  this.loadMore
               ) {
                  return this.loadPage(page + 1, dateFrom).pipe(
                     map((response) => [...response, ...list])
                  );
               }

               return of(list);
            })
         );
   }

   private mapResponseItem(item: BeatLeaderResponseItem): BeatLeaderItem {
      const [bsabId] = item.song.id.split('xxx');

      return {
         id: bsabId,
         rankedDate: item.difficulty.rankedTime
            ? new Date(item.difficulty.rankedTime * 1000)
            : null,
         stars: item.difficulty.stars,
      };
   }
}
