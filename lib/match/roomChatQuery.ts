import { queryOptions } from "@tanstack/react-query";
import { matchRoomApi } from "@/lib/api/endpoints";
import type { MatchRoomChatList } from "@/lib/api/types";
import { mergeMessages } from "./chat";

export function roomChatQuery(roomCode: string, userId: string) {
  return queryOptions({
    queryKey: ["match-chat", roomCode, userId] as const,
    queryFn: async ({ client, queryKey }): Promise<MatchRoomChatList> => {
      const page = await matchRoomApi.listChat(roomCode);
      const previous = client.getQueryData<MatchRoomChatList>(queryKey);
      return { ...page, messages: mergeMessages(previous?.messages ?? [], page.messages) };
    },
  });
}
