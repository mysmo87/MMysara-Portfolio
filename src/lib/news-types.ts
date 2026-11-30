import type { NewsCategory } from "@/content/types";

export interface NewsItem {
  id: string;
  title: string;
  url: string;
  publisher: string;
  category: NewsCategory;
  /** ISO 8601, or null when the feed gave no usable date. */
  publishedAt: string | null;
}

export interface NewsFeedResponse {
  /**
   * live: headlines retrieved in the latest refresh
   * cached: the latest refresh failed; showing the last verified headlines
   * unavailable: no verified headlines are available
   */
  status: "live" | "cached" | "unavailable";
  items: NewsItem[];
  /** When the headlines shown were retrieved. */
  updatedAt: string | null;
  refreshAfterSeconds: number;
}
