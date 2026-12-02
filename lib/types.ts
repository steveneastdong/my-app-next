export type Sport = "football" | "basketball" | "tennis" | "esports";
export type SportFilter = Sport | "all";

export type Team = {
  id: string;
  name: string;
  /** 队徽缩写，用于占位徽章 */
  short: string;
  /** 队徽主色（Tailwind 无法动态生成类名，因此用十六进制色值） */
  color: string;
};

export type MatchStatus = "live" | "upcoming" | "finished";

export type Match = {
  id: string;
  sport: Sport;
  league: string;
  round?: string;
  home: Team;
  away: Team;
  status: MatchStatus;
  homeScore?: number;
  awayScore?: number;
  /** 日期标签，如“今天”“明天”“12/06 周六” */
  day: string;
  /** 开赛时间，如“20:00” */
  time: string;
  venue?: string;
  /** 直播中比赛的进度描述基准，如足球分钟数 */
  liveBase?: number;
  /** 是否有视频直播 */
  hasStream?: boolean;
};

export type StandingRow = {
  rank: number;
  team: Team;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  points: number;
  form: ("W" | "D" | "L")[];
};

export type Standings = {
  league: string;
  sport: Sport;
  rows: StandingRow[];
};

export type NewsItem = {
  id: string;
  sport: Sport;
  title: string;
  summary: string;
  tag: string;
  publishedLabel: string;
};
