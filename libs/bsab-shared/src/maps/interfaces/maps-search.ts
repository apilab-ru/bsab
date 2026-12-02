import { OrderDirection } from '@bsab/api/request/request';

/** Paging and order parameters of a list request. */
export interface BaseSearch {
   limit: number;
   offset: number;
   orderField?: string;
   orderDirection?: OrderDirection;
}

/** Filter parameters of a maps request. */
export interface MapsFilter {
   tagsPositive?: string;
   tagsNegative?: string;
   search?: string;
   npsFrom?: string;
   npsTo?: string;
   dateFrom?: string;
   showed?: string;
   recommended?: string;
   ranked?: string;
   bpmFrom?: string;
   bpmTo?: string;
   durationFrom?: string;
   durationTo?: string;
   scoreFrom?: string;
   blRanked?: string;
}

/** Parameters of a maps list request. */
export interface MapsSearch extends BaseSearch, MapsFilter {}
