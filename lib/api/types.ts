export type MobilePlatform = "ANDROID" | "IOS";

export type SessionUser = {
  id: string;
  email: string;
  phone?: string | null;
  role: string;
  fcMobileWelcomePending?: boolean;
  profile?: { displayName: string; avatarUrl?: string | null } | null;
};

export type FcMobileStatus = {
  phone: string | null;
  displayName: string | null;
  playersOnline: number;
  profile: { platform: MobilePlatform | null; inGameName: string } | null;
  streamLinked: boolean;
  hasDayPass: boolean;
  balanceCoins: number;
  today: string;
  dayEndsAt: string;
  monthStart: string;
  monthEndsAt: string;
  prices: { dayPassCoins: number };
  prizes: { daily: number[]; monthly: number[] };
  day: PeriodTotals;
  month: PeriodTotals & { passDays: number; passDaysRequired: number; qualified: boolean };
};

export type PeriodTotals = { points: number; played: number; wins: number; draws: number; losses: number };

export type RecentMatch = {
  matchId: string;
  day: string;
  opponent: string;
  goalsFor: number;
  goalsAgainst: number;
  points: number;
};

export type PrizePeriodKind = "DAY" | "MONTH";

export type RoomResume = { roomCode: string | null; status: "ACTIVE" | "PENDING" | null };

export type QueueState =
  | { state: "IDLE"; lastMatchId?: string }
  | { state: "SEARCHING"; since: string }
  | {
      state: "MATCHED";
      matchId: string;
      roomCode: string | null;
      matchStatus: string;
      opponent: { id: string; displayName: string | null };
    };

export type LeaderboardRow = {
  rank: number;
  userId: string;
  displayName: string | null;
  avatarUrl: string | null;
  platform: MobilePlatform | null;
  points: number;
  played: number;
  wins: number;
  draws: number;
  losses: number;
  goalsFor: number;
  goalsAgainst: number;
  qualified: boolean;
  /** Pass days this month; null on the daily board. */
  passDays: number | null;
};

export type Leaderboard = {
  kind: PrizePeriodKind;
  periodStart: string;
  endsAt: string;
  status: "OPEN" | "CLOSED";
  /** Monthly only. */
  passDaysRequired: number | null;
  qualifiedCount: number;
  prizes: number[];
  payouts: Array<{ userId: string; place: number; coins: number }>;
  rows: LeaderboardRow[];
};

export type PrizePeriodSummary = {
  id: string;
  kind: PrizePeriodKind;
  periodStart: string;
  status: "OPEN" | "CLOSED";
  prizePoolCoins: number;
};

export type FcMobilePricing = {
  dayPassCoins: number;
  dailyPrizeCoins: number[];
  monthlyPrizeCoins: number[];
  monthlyMinPassDays: number;
};

export type StreamPlatform = "TWITCH" | "YOUTUBE";

export type MobileLobby = {
  takeoverInSeconds?: number | null;
  revision: number;
  hostId: string | null;
  code: string | null;
  url: string | null;
  confirmedPlayer1: boolean;
  confirmedPlayer2: boolean;
  expiresAt: string | null;
};

export type MobileLobbyAction = {
  action: "ready";
  revision: number;
  side: MatchRoomSide;
  kitColor: string;
} | {
  action: "claim" | "takeover" | "share" | "confirm" | "release";
  revision: number;
  code?: string;
  url?: string;
};

export type MatchRoomSide = "HOME" | "AWAY";

export type MatchRoomPlayer = {
  id: string;
  profile: { displayName: string } | null;
  gamingPlatformLinks?: Array<{ platformId: string }>;
};

export type MatchRoom = {
  id: string;
  mobileMatchdayV2?: boolean;
  roomCode: string;
  verificationCode?: string;
  status: "WAITING" | "ACTIVE" | "EXPIRED" | "COMPLETED";
  expiresAt: string;
  playerAJoinedAt: string | null;
  playerBJoinedAt: string | null;
  matchStartedAt: string | null;
  matchEndedAt: string | null;
  livePlayer1Score: number;
  livePlayer2Score: number;
  scoreAgreementStatus: string;
  player1ScoreConfirmedAt: string | null;
  player2ScoreConfirmedAt: string | null;
  disconnectReportedAt: string | null;
  forfeitType: string;
  player1Side?: MatchRoomSide | null;
  player2Side?: MatchRoomSide | null;
  player1KitColor?: string | null;
  player2KitColor?: string | null;
  match: {
    id: string;
    player1Id: string;
    player2Id: string;
    status: string;
    player1: MatchRoomPlayer;
    player2: MatchRoomPlayer;
    result: { status: string; player1Score: number; player2Score: number } | null;
  };
};

export type MatchRoomChatMessage = {
  id: string;
  matchId: string;
  matchRoomId: string | null;
  text: string | null;
  imageUrl: string | null;
  senderId: string;
  senderName: string;
  senderRole: "USER" | "ADMIN" | "SUPER_ADMIN";
  isAdmin: boolean;
  createdAt: string;
  readAt: string | null;
  isRead: boolean;
};

export type MatchRoomChatList = {
  messages: MatchRoomChatMessage[];
  hasMore: boolean;
  unreadCount: number;
};

export type StreamGate = {
  providerError?: boolean;
  verificationCode: string;
  bothActivated: boolean;
  atLeastOneActivated: boolean;
  atLeastOneLive: boolean;
  streamStable: boolean;
  streamSetupExpired: boolean;
  streamSetupDeadlineAt: string | null;
  player1: { activated: boolean; platform: string | null; isLive: boolean };
  player2: { activated: boolean; platform: string | null; isLive: boolean };
};
