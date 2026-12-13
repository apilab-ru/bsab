import { Injectable } from '@nestjs/common';
import {
   catchError,
   combineLatest,
   from,
   map,
   mapTo,
   Observable,
   of,
} from 'rxjs';
import { Connection, Repository, SelectQueryBuilder } from 'typeorm';
import { MapEntity } from '../entites/mapEntity';
import { ErrorsService } from '@utils/exceptions/errors-service';
import { MapsFilter, MapsSearch } from '../interfaces/maps-search';
import { OrderField } from '../interfaces/map';
import { MapDetail } from '@bsab/api/map/map-detail';
import { FindManyOptions } from 'typeorm/find-options/FindManyOptions';
import { UserMapShowEntity } from '../entites/userMapShowEntity';
import { PageResponse } from '@bsab/api/map/page';
import { OrderDirectionDTO } from '@bsab/api/request/request';

const COUNT_CACHE_TTL_MS = 5 * 60 * 1000;

const COUNT_CACHE_LIMIT = 500;

const FILTER_KEYS: (keyof MapsFilter)[] = [
   'tagsPositive',
   'tagsNegative',
   'search',
   'npsFrom',
   'npsTo',
   'dateFrom',
   'showed',
   'recommended',
   'ranked',
   'bpmFrom',
   'bpmTo',
   'durationFrom',
   'durationTo',
   'scoreFrom',
   'blRanked',
];

/** The ID of a map and the columns to change. Other columns keep their values. */
export type MapFieldsUpdate = Pick<MapEntity, 'id'> & Partial<MapEntity>;

/** A cached count query. It keeps the promise, so parallel requests share one query. */
interface CountCacheEntry {
   expiresAt: number;
   total: Promise<number>;
}

/**
 * Builds the count cache key from the filter values and the user data that the filter uses.
 */
function buildCountKey(query: MapsFilter, userId?: number): string {
   const filters = FILTER_KEYS.map((key) => query[key] ?? null);
   const isUserFilter =
      query.showed !== undefined || query.recommended !== undefined;

   return JSON.stringify({
      filters,
      isAnonymous: !userId,
      userId: isUserFilter ? userId ?? null : null,
   });
}

@Injectable()
export class MapsService {
   private repository: Repository<MapEntity>;
   private shownRepo: Repository<UserMapShowEntity>;
   private countCache = new Map<string, CountCacheEntry>();

   constructor(connection: Connection, private errorsService: ErrorsService) {
      this.repository = connection.getRepository(MapEntity);
      this.shownRepo = connection.getRepository(UserMapShowEntity);
   }

   markAsShowedList(userId: number, ids: string[]): Promise<void> {
      const list = ids.map((mapId) => ({ userId, mapId }));

      return this.shownRepo.upsert(list, ['mapId', 'userId']).then();
   }

   getByIds(ids: string[]): Observable<MapEntity[]> {
      return from(this.repository.findByIds(ids));
   }

   /**
    * Saves only the given columns of each map. A failed map goes to the errors table.
    */
   updateFields(list: MapFieldsUpdate[]): Observable<void> {
      if (!list.length) {
         return of(undefined);
      }

      return combineLatest(
         list.map(({ id, ...fields }) =>
            from(this.repository.update(id, fields)).pipe(
               catchError((error) => {
                  this.errorsService.addError(error, { id, ...fields });

                  return of(null);
               })
            )
         )
      ).pipe(mapTo(undefined));
   }

   upsertItem(item: MapEntity): Observable<MapEntity> {
      return from(this.repository.upsert(item, ['id'])).pipe(map(() => item));
   }

   saveList(list: MapEntity[]): Observable<MapEntity[]> {
      if (!list.length) {
         return of([]);
      }

      return combineLatest(
         list.map((item) =>
            this.upsertItem(item).pipe(
               catchError((error) => {
                  this.errorsService.addError(error, item);

                  return of(null);
               })
            )
         )
      ).pipe(mapTo(list));
   }

   loadListDetails(
      query: MapsSearch,
      userId?: number
   ): Promise<PageResponse<MapDetail>> {
      const maxLimit = 100;

      return this.loadList(query, maxLimit, userId).then((res) => ({
         ...res,
         list: res.list.map((item) => this.mapConvert(item)),
      }));
   }

   loadById(id: string): Promise<MapDetail> {
      return this.repository
         .findOneBy({
            id,
         })
         .then((res) => {
            if (!res) {
               throw new Error('notFound');
            }

            return this.mapConvert(res);
         });
   }

   loadSource(options?: FindManyOptions<MapEntity>): Promise<MapEntity[]> {
      return this.repository.find(options);
   }

   async loadList(
      query: MapsSearch,
      maxLimit = 100,
      userId?: number
   ): Promise<PageResponse<MapEntity>> {
      const queryRunner = this.buildFilterQuery(query, userId);
      const limit = Math.min(query.limit || 10, maxLimit);
      const offset = query.offset || 0;

      queryRunner.limit(limit);
      queryRunner.offset(offset);

      const orderFiled = OrderField[query.orderField] || OrderField.createdAt;
      const orderDirection =
         OrderDirectionDTO[query.orderDirection] || OrderDirectionDTO.desc;

      queryRunner.orderBy(orderFiled, orderDirection);
      queryRunner.addOrderBy('maps.id', orderDirection);

      const list = await queryRunner.getMany();

      return {
         list,
         offset,
         limit,
      };
   }

   loadCount(query: MapsFilter, userId?: number): Promise<number> {
      const key = buildCountKey(query, userId);
      const now = Date.now();
      const cached = this.countCache.get(key);

      if (cached && cached.expiresAt > now) {
         return cached.total;
      }

      this.countCache.delete(key);

      if (this.countCache.size >= COUNT_CACHE_LIMIT) {
         const oldestKey = this.countCache.keys().next().value;

         this.countCache.delete(oldestKey);
      }

      const total = this.buildFilterQuery(query, userId).getCount();

      this.countCache.set(key, { expiresAt: now + COUNT_CACHE_TTL_MS, total });

      total.catch(() => {
         if (this.countCache.get(key)?.total === total) {
            this.countCache.delete(key);
         }
      });

      return total;
   }

   private buildFilterQuery(
      query: MapsFilter,
      userId?: number
   ): SelectQueryBuilder<MapEntity> {
      const queryRunner = this.repository.createQueryBuilder('maps');

      if (!userId) {
         queryRunner.andWhere('maps.originalCoverURL IS NOT NULL');
      }

      if (query.search) {
         queryRunner.andWhere(
            '(maps.name like :search ' +
               'or maps.description like :search ' +
               'or maps.songName like :search' +
               ')',
            {
               search: '%' + query.search + '%',
            }
         );
      }

      if (query.tagsPositive) {
         const ids = JSON.parse(query.tagsPositive).map((it) => +it);

         if (ids.length) {
            queryRunner.andWhere(
               '(' +
                  ids
                     .map((tag) => `JSON_CONTAINS(maps.tags, "${tag}")`)
                     .join(' AND ') +
                  ')'
            );
         }
      }

      if (query.tagsNegative) {
         const ids = JSON.parse(query.tagsNegative).map((it) => +it);

         if (ids.length) {
            queryRunner.andWhere(
               '(' +
                  ids
                     .map((tag) => `not JSON_CONTAINS(maps.tags, "${tag}")`)
                     .join(' AND ') +
                  ')'
            );
         }
      }

      if (query.npsFrom) {
         queryRunner.andWhere('maps.maxNps >= :npsFrom', {
            npsFrom: query.npsFrom,
         });
      }

      if (query.npsTo) {
         queryRunner.andWhere('maps.minNps <= :npsTo', {
            npsTo: query.npsTo,
         });
      }

      if (query.dateFrom) {
         queryRunner.andWhere('DATE(maps.createdAt) >= :dateFrom', {
            dateFrom: query.dateFrom,
         });
      }

      if (query.showed !== undefined && userId) {
         queryRunner.leftJoin(
            'user_map_show',
            'userShown',
            'userShown.mapId = maps.id and userShown.userId = :userId',
            { userId }
         );

         queryRunner.andWhere(
            `userShown.userId ${
               query.showed === 'true' ? '= ' + userId : 'IS NULL'
            }`,
            {
               showed: query.showed === 'true' ? userId : '',
            }
         );
      }

      if (query.bpmFrom) {
         queryRunner.andWhere('bpm >= :bpmFrom', {
            bpmFrom: query.bpmFrom,
         });
      }

      if (query.bpmTo) {
         queryRunner.andWhere('bpm <= :bpmTo', {
            bpmTo: query.bpmTo,
         });
      }

      if (query.recommended && userId) {
         queryRunner.distinctOn(['maps.id']);

         queryRunner.leftJoin(
            'user_songs',
            'us',
            '(us.song = maps.songName or us.song = maps.songSubName) and us.user_id = :userId',
            { userId }
         );

         queryRunner.leftJoin(
            'user_artists',
            'ua',
            'ua.artist = maps.songAuthorName and ua.user_id = :userId',
            { userId }
         );

         queryRunner.andWhere('((us.id is not NULL) or (ua.id is not NULL))');
      }

      if (query.ranked) {
         queryRunner.andWhere('ranked = :ranked', {
            ranked: query.ranked === 'true' ? 1 : 0,
         });
      }

      if (query.durationFrom) {
         queryRunner.andWhere('duration >= :durationFrom', {
            durationFrom: query.durationFrom,
         });
      }

      if (query.durationTo) {
         queryRunner.andWhere('duration <= :durationTo', {
            durationTo: query.durationTo,
         });
      }

      if (query.scoreFrom) {
         queryRunner.andWhere('JSON_EXTRACT(maps.stats, "$.score") >= :score', {
            score: +query.scoreFrom / 100,
         });
      }

      if (query.blRanked) {
         queryRunner.andWhere('blRankedDate is not NULL');
      }

      return queryRunner;
   }

   private mapConvert(item: MapEntity): MapDetail {
      return {
         ...item,
         showed: false,
         sourceUrl: item.downloadURL,
         author: '',
         createdAt: item.createdAt as undefined as string,
         updatedAt: item.updatedAt as undefined as string,
      };
   }

   markAsShowed(id: string, userId: number): Promise<void> {
      return this.markAsShowedList(userId, [id]);
   }

   markAsNotWorking(id: string): Promise<void> {
      return this.repository
         .findOneBy({
            id,
         })
         .then((entity) => {
            if (!entity) {
               throw new Error('notFound');
            }

            entity.version = '3';

            return this.repository.save(entity).then(() => {});
         });
   }
}
