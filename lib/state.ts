import type { Profile, chart, calendar } from "./engines";
import type { Draw } from "./content";
export type State = {
  profile: Profile;
  joined: boolean;
  awards: Record<string, number>;
  draws: Record<string, Draw>;
  lines: number[];
  readings: number[][];
  plans?: Record<
    string,
    {
      sign: number;
      topic: import("./outlook").Topic;
      action: string;
      done: boolean;
    }
  >;
  journal: Record<string, string[]>;
  saved: Record<string, string>;
  messages: string[][];
  usage: Record<string, number>;
  tokens: number;
  expires: string;
  bills: string[];
  disabled: boolean;
};
export type View = {
  handoff?: import("./duo").Host;
  voiceService: import("./performance").VoiceService;
  turn?: import("./guide").Turn;
  pushEnabled: boolean;
  account: boolean;
  media: import("./editor").Catalog["media"];
  state: State;
  days: (ReturnType<typeof calendar> & {
    edited: boolean;
    article?: string;
    areas?: import("./outlook").Areas;
  })[];
  day: ReturnType<typeof calendar> & {
    edited?: boolean;
    article?: string;
    areas?: import("./outlook").Areas;
  };
  chart: ReturnType<typeof chart>;
  prices: number[];
  ai: boolean;
  admin: boolean;
  calendarSign?: number;
  calendar?: View["day"][];
};
