import { type SearchValue } from '@bsab/ui-kit/filter';
import { FilterKey, type FilterRequest } from '@bsab/api/request/request';

export const ORDER_FIELDS = [
   {
      name: 'Date added',
      key: 'createdAt',
   },
   {
      name: 'Min Nps',
      key: 'minNps',
   },
   {
      name: 'Max Nps',
      key: 'maxNps',
   },
   {
      name: 'BPM',
      key: 'bpm',
   },
   {
      name: 'Score',
      key: 'score',
   },
   {
      name: 'BLRankedDate',
      key: 'bkRankedDate',
   },
];

export function prepareFilterRequest(items: SearchValue[]): FilterRequest {
   const tagsPositive = items
      .filter((it) => it.key === FilterKey.tags && !it.not)
      .map((item) => +item.value);
   const tagsNegative = items
      .filter((it) => it.key === FilterKey.tags && it.not)
      .map((item) => +item.value);

   const args: Omit<FilterRequest, 'tags'> = {};

   Object.keys(FilterKey)
      .filter((key) => key !== 'tags')
      .forEach((key) => {
         // @ts-expect-error -- dynamic key assignment on a typed object
         args[key] = findValueByKey<string>(items, key as FilterKey);
      });

   return {
      tagsPositive,
      tagsNegative,
      ...args,
   };
}

function findValueByKey<T>(
   items: SearchValue[],
   key: FilterKey
): T | undefined {
   return items.find((it) => it.key === key)?.value as T | undefined;
}
