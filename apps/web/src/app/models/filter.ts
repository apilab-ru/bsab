import { type ElementType } from 'react';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import BarChartIcon from '@mui/icons-material/BarChart';
import CalendarTodayIcon from '@mui/icons-material/CalendarTodayOutlined';
import ShowChartIcon from '@mui/icons-material/ShowChart';
import StarBorderIcon from '@mui/icons-material/StarBorder';
import { FilterKey, type Tag } from '@bsab/api/request/request';
import { TAGS } from '@bsab/ui-kit/filter/models/tags';

/** A filter with a lower limit, an upper limit or both. */
export interface RangeFilterGroup {
   name: string;
   icon: ElementType;
   inputType: 'number' | 'date';
   /** The unit that the input labels show. */
   unit?: string;
   /** The unit that the active filter shows after the value. */
   suffix?: string;
   from?: FilterKey;
   to?: FilterKey;
}

/** A filter with the values "yes" and "no". */
export interface FlagFilter {
   key: FilterKey;
   name: string;
   /** The server ignores "no" for some filters. */
   hasNo: boolean;
   userRequired: boolean;
}

/** A titled list of tags in the tags popover. */
export interface TagSection {
   name: string;
   tags: Tag[];
}

export enum TagFilterState {
   included = 'included',
   excluded = 'excluded',
   none = 'none',
}

export const RANGE_FILTERS: RangeFilterGroup[] = [
   {
      name: 'NPS',
      icon: BarChartIcon,
      inputType: 'number',
      from: FilterKey.npsFrom,
      to: FilterKey.npsTo,
   },
   {
      name: 'BPM',
      icon: ShowChartIcon,
      inputType: 'number',
      from: FilterKey.bpmFrom,
      to: FilterKey.bpmTo,
   },
   {
      name: 'Duration',
      icon: AccessTimeIcon,
      inputType: 'number',
      unit: 'seconds',
      suffix: ' s',
      from: FilterKey.durationFrom,
      to: FilterKey.durationTo,
   },
   {
      name: 'Score',
      icon: StarBorderIcon,
      inputType: 'number',
      unit: '%',
      suffix: '%',
      from: FilterKey.scoreFrom,
   },
   {
      name: 'Date added',
      icon: CalendarTodayIcon,
      inputType: 'date',
      from: FilterKey.dateFrom,
   },
];

export const FLAG_FILTERS: FlagFilter[] = [
   {
      key: FilterKey.ranked,
      name: 'Ranked',
      hasNo: true,
      userRequired: false,
   },
   {
      key: FilterKey.blRanked,
      name: 'BL Ranked',
      hasNo: false,
      userRequired: false,
   },
   {
      key: FilterKey.showed,
      name: 'Viewed',
      hasNo: true,
      userRequired: true,
   },
   {
      key: FilterKey.recommended,
      name: 'Recommended',
      hasNo: false,
      userRequired: true,
   },
];

const STYLE_TAG_NAMES = [
   'Accuracy',
   'Balanced',
   'Challenge',
   'Dance',
   'DanceStyle',
   'Fitness',
   'Speed',
   'Tech',
];

export const SORTED_TAGS: Tag[] = TAGS.filter((tag) => tag.name).sort((a, b) =>
   a.name.localeCompare(b.name)
);

export const TAG_SECTIONS: TagSection[] = [
   {
      name: 'Style',
      tags: SORTED_TAGS.filter((tag) => STYLE_TAG_NAMES.includes(tag.name)),
   },
   {
      name: 'Genre',
      tags: SORTED_TAGS.filter((tag) => !STYLE_TAG_NAMES.includes(tag.name)),
   },
];
