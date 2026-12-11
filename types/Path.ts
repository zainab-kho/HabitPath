export interface Path {
  id: string;
  name: string;
  // a hex code like '#589B72'
  color: string;
  habitIds: string[];
  endDate?: string;
  createdDate: string;
  archived?: { archivedDate: string };
  paused?: boolean;
  paused_at?: string;
  archived_at?: string;
  sort_order?: number;
}