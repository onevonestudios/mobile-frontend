export const STATUS_KEY = ["fc-mobile", "status"] as const;
export const QUEUE_KEY = ["fc-mobile", "queue"] as const;
export const ONLINE_KEY = ["fc-mobile", "online"] as const;
export const recentMatchesKey = (userId?: string) => ["fc-mobile", "recent-matches", userId] as const;

export const PRESENCE_POLL_MS = 5000;
