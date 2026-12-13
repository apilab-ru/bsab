import { Injectable } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { combineLatest, map, Observable, of, switchMap, take } from 'rxjs';
import { BeatSaverItem } from '../interfaces/beatsaver';
import { TagsService } from '@bsab/shared/maps/services/tags-service';
import { MapEntity } from '@bsab/shared/maps/entites/mapEntity';
import { AuthorsService } from './authors-service';
import {
   MapFieldsUpdate,
   MapsService,
} from '@bsab/shared/maps/services/maps-service';

import { flatMap, uniq } from 'lodash';
import { convertBeatSaverItem } from './beat-saver-convert';

@Injectable()
export class ParserBeatSaverService {
   private api = 'https://beatsaver.com/api/';

   constructor(
      private httpService: HttpService,
      private tagsService: TagsService,
      private authorsService: AuthorsService,
      private mapsService: MapsService
   ) {}

   loadPage(page = 0, reload = false): Observable<MapEntity[]> {
      const docs$ = this.httpService
         .get<{
            docs: BeatSaverItem[];
         }>(this.api + `search/text/${page}?sortOrder=Relevance`)
         .pipe(
            map((res) => this.filterIncorrectSourceMaps(res.data.docs)),
            switchMap((list) => {
               return this.mapsService.getByIds(list.map((it) => it.id)).pipe(
                  map((foundedList) => {
                     const newItems = list.filter(
                        (it) => !foundedList.find((f) => f.id === it.id)
                     );

                     const updateItems = !reload
                        ? []
                        : list.filter((it) =>
                             foundedList.find((f) => f.id === it.id)
                          );

                     return {
                        newItems,
                        updateItems: {
                           list: updateItems,
                           founded: foundedList,
                        },
                     };
                  })
               );
            })
         );

      return docs$.pipe(
         switchMap(({ newItems, updateItems }) =>
            combineLatest([
               this.addMaps(newItems),
               this.updateMaps(updateItems.list, updateItems.founded),
            ])
         ),
         take(1),
         map((list) => list.flat())
      );
   }

   private addMaps(list: BeatSaverItem[]): Observable<MapEntity[]> {
      if (!list.length) {
         return of([]);
      }

      const tags = uniq(flatMap(list, (it) => it.tags)).filter((tag) => !!tag);

      return this.tagsService.findTags(tags).pipe(
         switchMap((tagsMap) =>
            combineLatest(list.map((item) => this.convertItem(item, tagsMap)))
         ),
         switchMap((list) => this.mapsService.saveList(list))
      );
   }

   /**
    * Saves only the fields that BeatSaver changes. Other columns, such as `blRankedDate`, keep their values.
    */
   private updateMaps(
      sourceList: BeatSaverItem[],
      list: MapEntity[]
   ): Observable<MapEntity[]> {
      if (!sourceList.length) {
         return of([]);
      }

      const updateList: MapFieldsUpdate[] = sourceList.map((source) => {
         const version = source.versions[source.versions.length - 1]!;

         return {
            id: source.id,
            originalCoverURL: version.coverURL,
            originalDownloadURL: version.downloadURL,
            originalSoundURL: version.previewURL,
            updatedAt: new Date(source.updatedAt),
            lastPublishedAt: new Date(source.lastPublishedAt),
            ranked: source.ranked,
            stats: source.stats,
         };
      });

      return this.mapsService.updateFields(updateList).pipe(map(() => list));
   }

   private filterIncorrectSourceMaps(list: BeatSaverItem[]): BeatSaverItem[] {
      return list.filter((item) => item.metadata.duration > 90);
   }

   private convertItem(
      item: BeatSaverItem,
      tagsMap: Record<string, number>
   ): Observable<MapEntity> {
      this.authorsService.pushAuthor(item.uploader);

      return of(
         convertBeatSaverItem(
            item,
            this.tagsService.idsByTags(item.tags, tagsMap)
         )
      );
   }
}
