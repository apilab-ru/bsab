/** A ranked BeatLeader map. `rankedDate` is `null` when BeatLeader does not give it. */
export interface BeatLeaderItem {
   id: string;
   rankedDate: Date | null;
   stars: number;
}

export interface BeatLeaderResponseItem {
   song: {
      id: string;
   };
   difficulty: {
      rankedTime: number;
      stars: number;
   };
}

export interface BeatLeaderResponse {
   metadata: {
      itemsPerPage: number;
      page: number;
      total: number;
   };
   data: BeatLeaderResponseItem[];
}
