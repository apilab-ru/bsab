/** One page of items. */
export interface PageResponse<T> {
   list: T[];
   offset: number;
   limit: number;
}

/** The number of items that match a filter. */
export interface CountResponse {
   total: number;
}
