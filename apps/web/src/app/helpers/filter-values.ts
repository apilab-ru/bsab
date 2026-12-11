import { FilterKey, type Tag } from '@bsab/api/request/request';
import { type SearchValue } from '@bsab/ui-kit/filter';
import { SORTED_TAGS, TagFilterState } from '../models/filter';

/**
 * Tells if a filter value belongs to the tag.
 */
function isTagValue(item: SearchValue, tagId: number): boolean {
   return item.key === FilterKey.tags && item.value === tagId.toString();
}

/**
 * Returns the value of a filter that can have only one value.
 */
export function getFilterValue(
   values: SearchValue[],
   key: FilterKey
): string | undefined {
   return values.find((item) => item.key === key)?.value;
}

/**
 * Replaces the value of a filter that can have only one value. An empty value removes the filter.
 */
export function setFilterValue(
   values: SearchValue[],
   key: FilterKey,
   value: string
): SearchValue[] {
   const index = values.findIndex((item) => item.key === key);
   const others = values.filter((item) => item.key !== key);

   if (!value) return others;

   // The position does not change, so the active filters do not move.
   others.splice(index === -1 ? others.length : index, 0, { key, value });

   return others;
}

/**
 * Tells if the filter includes the tag, excludes it or does not use it.
 */
export function getTagState(
   values: SearchValue[],
   tagId: number
): TagFilterState {
   const item = values.find((it) => isTagValue(it, tagId));

   if (!item) return TagFilterState.none;

   return item.not ? TagFilterState.excluded : TagFilterState.included;
}

/**
 * Includes the tag in the filter. An excluded tag becomes included.
 */
export function includeTag(
   values: SearchValue[],
   tagId: number
): SearchValue[] {
   if (getTagState(values, tagId) === TagFilterState.included) return values;

   return [
      ...values.filter((item) => !isTagValue(item, tagId)),
      { key: FilterKey.tags, value: tagId.toString() },
   ];
}

/**
 * Selects the next state of the tag: included, excluded and then not used.
 */
export function toggleTag(values: SearchValue[], tagId: number): SearchValue[] {
   const state = getTagState(values, tagId);

   if (state === TagFilterState.none) return includeTag(values, tagId);

   if (state === TagFilterState.excluded)
      return values.filter((item) => !isTagValue(item, tagId));

   return values.map((item) =>
      isTagValue(item, tagId) ? { ...item, not: true } : item
   );
}

/**
 * Removes the characters that do not change the meaning of a tag, so "jpop" finds "J-Pop".
 */
function normalizeTagText(text: string): string {
   return text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
}

/**
 * Finds the tags that contain the text. The tags that start with the text come first.
 */
export function findTags(text: string, tags: Tag[] = SORTED_TAGS): Tag[] {
   const query = normalizeTagText(text);

   if (!query) return [];

   const matches = tags.filter((tag) =>
      normalizeTagText(tag.name).includes(query)
   );
   const isPrefix = (tag: Tag) => normalizeTagText(tag.name).startsWith(query);

   return [
      ...matches.filter(isPrefix),
      ...matches.filter((tag) => !isPrefix(tag)),
   ];
}
