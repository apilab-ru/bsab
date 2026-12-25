/** Query parameters for a BeatSaver import. */
export interface ParserBeatQuery {
   page?: number;
   reload?: string;
}

/** Progress of the latest BeatSaver import. */
export interface ParserProgress {
   date?: string;
   stopDate?: string;
   time?: number;
   page?: number;
}
