export type Quality = "360" | "480" | "720" | "1080" | "best";

export interface VideoOptions {
  /** The sharpest picture you want. A video that has less comes at its own best. Default "1080". */
  quality?: Quality;
  /** Only the part from this second... */
  start?: number;
  /** ...to this one, up to 180 seconds. */
  end?: number;
  /** Default: the SUPRSONIC_API_KEY environment variable. */
  apiKey?: string;
}

export interface VideoLink {
  status: "done";
  download_url: string;
  filename: string;
  [field: string]: unknown;
}

export declare const KEY_URL: string;
/** Saves one video as MP4 and gives its path. */
export declare function mp4(url: string, options?: VideoOptions & { folder?: string }): Promise<string>;
/** The MP4 behind a link that works for an hour. */
export declare function mp4Link(url: string, options?: VideoOptions): Promise<VideoLink>;
/** The links of a playlist or channel (1 credit). */
export declare function videosOf(url: string, options?: { first?: number; apiKey?: string }): Promise<string[]>;
