"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useReducedMotion } from "framer-motion";
import { Check, CheckCheck, ImagePlus, Loader2, MessageCircle, Send, ShieldCheck, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/sonner";
import { ApiError } from "@/lib/api/client";
import { matchRoomApi } from "@/lib/api/endpoints";
import type { MatchRoomChatList, MatchRoomChatMessage } from "@/lib/api/types";
import {
  MATCH_CHAT_IMAGE_MIMES,
  MATCH_CHAT_MAX_LENGTH,
  MATCH_CHAT_POLL_MS,
  appendChatMessage,
  formatChatTime,
  mergeMessages,
  validateChatImage,
} from "@/lib/match/chat";
import { useMatchRoomSocket } from "@/lib/match/useMatchRoomSocket";
import { cn } from "@/lib/utils";

export function MatchRoomChat({ roomCode, currentUserId }: { roomCode: string; currentUserId: string }) {
  const { socket, connected } = useMatchRoomSocket(roomCode);
  const reduced = useReducedMotion();
  const queryClient = useQueryClient();
  const chatKey = useMemo(() => ["match-chat", roomCode, currentUserId] as const, [roomCode, currentUserId]);
  const [isOpen, setIsOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [pendingImage, setPendingImage] = useState<{ file: File; previewUrl: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const history = useQuery({
    queryKey: chatKey,
    queryFn: async () => {
      const page = await matchRoomApi.listChat(roomCode);
      const previous = queryClient.getQueryData<MatchRoomChatList>(chatKey);
      return { ...page, messages: mergeMessages(previous?.messages ?? [], page.messages) };
    },
    refetchInterval: MATCH_CHAT_POLL_MS,
  });
  const messages = history.data?.messages ?? [];
  const unread = history.data?.unreadCount ?? 0;
  const append = useCallback((message: MatchRoomChatMessage) => {
    queryClient.setQueryData<MatchRoomChatList>(chatKey, (previous) =>
      appendChatMessage(previous, message, currentUserId),
    );
  }, [chatKey, currentUserId, queryClient]);

  const sendText = useMutation({
    mutationFn: (text: string) => matchRoomApi.sendChat(roomCode, text),
  });
  const sendImage = useMutation({
    mutationFn: ({ file, caption }: { file: File; caption?: string }) =>
      matchRoomApi.sendChatImage(roomCode, file, caption),
  });
  const { mutate: markRead } = useMutation({
    mutationFn: ({ code }: { code: string; snapshot: MatchRoomChatList }) => matchRoomApi.markChatRead(code),
    onSuccess: (_, { snapshot }) => {
      queryClient.setQueryData<MatchRoomChatList>(chatKey, (prev) => prev === snapshot ? { ...prev, unreadCount: 0 } : prev);
    },
  });
  const isBusy = sendText.isPending || sendImage.isPending;

  useEffect(() => {
    if (isOpen && history.data && unread > 0) markRead({ code: roomCode, snapshot: history.data });
  }, [isOpen, unread, history.data, roomCode, markRead]);

  useEffect(() => {
    if (!socket) return;
    socket.on("room:chat", append);
    return () => {
      socket.off("room:chat", append);
    };
  }, [socket, append]);

  useEffect(() => {
    if (isOpen) {
      bottomRef.current?.scrollIntoView({ behavior: reduced ? "instant" : "smooth" });
    }
  }, [isOpen, messages.length, reduced]);

  useEffect(() => {
    return () => {
      if (pendingImage) URL.revokeObjectURL(pendingImage.previewUrl);
    };
  }, [pendingImage]);

  const handleFileSelected = useCallback((file: File | null) => {
    if (!file) return;
    const error = validateChatImage(file);
    if (error) {
      toast.error(error);
      return;
    }
    setPendingImage((prev) => {
      if (prev) URL.revokeObjectURL(prev.previewUrl);
      return { file, previewUrl: URL.createObjectURL(file) };
    });
  }, []);

  const clearPendingImage = useCallback(() => {
    setPendingImage((prev) => {
      if (prev) URL.revokeObjectURL(prev.previewUrl);
      return null;
    });
    if (fileInputRef.current) fileInputRef.current.value = "";
  }, []);

  const handleInput = useCallback((ev: React.ChangeEvent<HTMLTextAreaElement>) => {
    setDraft(ev.target.value);
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 120)}px`;
    }
  }, []);

  useEffect(() => {
    if (draft === "" && textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }
  }, [draft]);

  const submit = useCallback(async () => {
    if (isBusy) return;
    const caption = draft.trim();
    try {
      if (pendingImage) {
        const created = await sendImage.mutateAsync({
          file: pendingImage.file,
          caption: caption || undefined,
        });
        append(created);
        setDraft("");
        clearPendingImage();
        return;
      }
      if (!caption) return;
      const created = await sendText.mutateAsync(caption);
      append(created);
      setDraft("");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not send message");
    }
  }, [draft, isBusy, pendingImage, sendImage, sendText, clearPendingImage, append]);

  return (
    <div className="fixed right-[max(0.75rem,calc(50%-13rem))] bottom-24 z-40 flex flex-col items-end gap-3 print:hidden safe-bottom">
      {isOpen && (
        <div className="flex h-[min(32rem,calc(100dvh-11rem))] w-[min(92vw,24rem)] flex-col overflow-hidden rounded-play border border-border/50 bg-slate-50 shadow-2xl">
          <div className="flex shrink-0 items-center justify-between bg-play-blue px-4 py-3.5">
            <div className="flex min-w-0 items-center gap-3">
              <div className="relative flex size-9 shrink-0 items-center justify-center rounded-full bg-white/70 text-play-ink">
                <MessageCircle className="size-5" />
                <span
                  className={cn(
                    "absolute bottom-0 right-0 size-2.5 rounded-full border-2 border-background",
                    connected ? "bg-emerald-500" : "bg-muted-foreground/40",
                  )}
                />
              </div>
              <div className="flex min-w-0 flex-col">
                <h3 className="truncate text-sm font-semibold leading-tight text-foreground">Match Chat</h3>
                <p className="truncate text-xs font-medium text-muted-foreground">
                  {connected ? "Connected" : "Connecting..."}
                </p>
              </div>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setIsOpen(false)}
              aria-label="Close chat"
              className="size-8 shrink-0 rounded-full text-muted-foreground"
            >
              <X className="size-4" />
            </Button>
          </div>

          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-4 py-4">
            {history.isLoading ? (
              <div className="flex h-full items-center justify-center text-muted-foreground">
                <Loader2 className="size-6 animate-spin text-primary/50" />
              </div>
            ) : messages.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center space-y-3 text-center">
                <div className="flex size-12 items-center justify-center rounded-full border border-border/50 bg-background shadow-sm">
                  <MessageCircle className="size-6 text-muted-foreground/50" />
                </div>
                <p className="max-w-[12rem] text-sm font-medium text-muted-foreground">
                  No messages yet. Say hello to your opponent.
                </p>
              </div>
            ) : (
              messages.map((m, i) => {
                const mine = m.senderId === currentUserId;
                const showHeader = i === 0 || messages[i - 1].senderId !== m.senderId;
                return (
                  <div
                    key={m.id}
                    className={cn("flex w-full", mine ? "justify-end" : "justify-start", showHeader ? "mt-4" : "mt-1")}
                  >
                    <div className={cn("flex max-w-[85%] flex-col", mine ? "items-end" : "items-start")}>
                      {showHeader && (
                        <span
                          className={cn(
                            "mb-1 flex items-center gap-1.5 px-1 text-[11px] font-medium tracking-wide",
                            m.isAdmin ? "text-amber-600" : mine ? "text-muted-foreground" : "text-foreground/70",
                          )}
                        >
                          {m.isAdmin ? <ShieldCheck className="size-3.5" /> : null}
                          {mine ? "You" : m.senderName}
                          {m.isAdmin ? " · Admin" : ""}
                        </span>
                      )}
                      <div
                        className={cn(
                          "relative overflow-hidden text-[15px] leading-relaxed shadow-sm",
                          m.isAdmin
                            ? "rounded-2xl border border-amber-200/60 bg-amber-50/80 text-amber-950"
                            : mine
                              ? "rounded-2xl bg-primary text-primary-foreground"
                              : "rounded-2xl border border-border/40 bg-card text-card-foreground",
                          mine ? (showHeader ? "rounded-br-sm" : "rounded-r-sm") : showHeader ? "rounded-bl-sm" : "rounded-l-sm",
                        )}
                      >
                        {m.imageUrl ? (
                          <a
                            href={m.imageUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="block focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset"
                            aria-label="Open image in new tab"
                          >
                            <Image
                              src={m.imageUrl}
                              alt={m.text ? m.text : "Chat image attachment"}
                              width={400}
                              height={400}
                              unoptimized
                              className={cn(
                                "block h-auto max-h-80 w-full object-cover",
                                m.text ? "border-b border-border/10" : "",
                              )}
                            />
                          </a>
                        ) : null}
                        {m.text ? <div className="whitespace-pre-wrap break-words px-3.5 py-2">{m.text}</div> : null}
                      </div>
                      <span
                        className={cn(
                          "mt-1 flex items-center gap-1 px-1 text-[10px] font-medium text-muted-foreground/60",
                          mine ? "justify-end" : "justify-start",
                        )}
                      >
                        {formatChatTime(m.createdAt)}
                        {mine && !m.isAdmin ? (
                          m.isRead ? (
                            <CheckCheck className="size-3.5 text-play-link" aria-label="Read by opponent" />
                          ) : (
                            <Check className="size-3.5" aria-label="Sent" />
                          )
                        ) : null}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
            <div ref={bottomRef} />
          </div>

          <div className="z-10 shrink-0 border-t border-border/40 bg-background p-3">
            {pendingImage ? (
              <div className="mb-3 flex items-center gap-3 rounded-xl border border-border/50 bg-muted/30 p-2 pr-3">
                <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-md border border-border/50">
                  <Image
                    src={pendingImage.previewUrl}
                    alt="Selected attachment preview"
                    fill
                    unoptimized
                    className="object-cover"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-foreground">{pendingImage.file.name}</p>
                  <p className="text-xs text-muted-foreground">{(pendingImage.file.size / 1024).toFixed(0)} KB</p>
                </div>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  onClick={clearPendingImage}
                  aria-label="Remove selected image"
                  className="size-8 shrink-0 rounded-full text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                >
                  <X className="size-4" />
                </Button>
              </div>
            ) : null}
            <div className="flex items-end gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept={MATCH_CHAT_IMAGE_MIMES.join(",")}
                className="hidden"
                onChange={(ev) => {
                  handleFileSelected(ev.target.files?.[0] ?? null);
                  ev.target.value = "";
                }}
              />
              <Button
                type="button"
                size="icon"
                variant="ghost"
                onClick={() => fileInputRef.current?.click()}
                disabled={isBusy}
                aria-label="Attach image"
                className="mb-0.5 size-9 shrink-0 rounded-full text-muted-foreground"
              >
                <ImagePlus className="size-5" />
              </Button>
              <div className="relative flex-1">
                <textarea
                  ref={textareaRef}
                  value={draft}
                  onChange={handleInput}
                  onKeyDown={(ev) => {
                    if (ev.key === "Enter" && !ev.shiftKey) {
                      ev.preventDefault();
                      void submit();
                    }
                  }}
                  placeholder={pendingImage ? "Add a caption..." : "Type a message..."}
                  maxLength={MATCH_CHAT_MAX_LENGTH}
                  disabled={isBusy}
                  rows={1}
                  className="min-h-[44px] max-h-[120px] w-full resize-none rounded-2xl border border-border/50 bg-muted/50 py-3 pl-4 pr-12 text-sm outline-none focus-visible:ring-1 focus-visible:ring-primary"
                />
                <Button
                  type="button"
                  size="icon"
                  disabled={isBusy || (!draft.trim() && !pendingImage)}
                  onClick={() => void submit()}
                  aria-label="Send message"
                  className={cn(
                    "absolute bottom-1.5 right-1.5 size-8 shrink-0 rounded-full",
                    draft.trim() || pendingImage
                      ? "shadow-sm"
                      : "bg-muted text-muted-foreground hover:bg-muted",
                  )}
                >
                  {isBusy ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {!isOpen && (
        <Button
          type="button"
          onClick={() => setIsOpen(true)}
          className="group relative h-12 gap-2.5 rounded-full font-semibold shadow-lg motion-safe:transition-transform motion-safe:active:scale-95"
          aria-label="Open match chat"
        >
          <div className="relative flex items-center justify-center">
            <MessageCircle className="size-5" />
            {unread > 0 && (
              <span className="absolute -right-1.5 -top-1.5 flex size-4 items-center justify-center rounded-full border-2 border-primary bg-destructive text-[9px] font-bold text-destructive-foreground">
                {unread > 9 ? "9+" : unread}
              </span>
            )}
          </div>
          <span>Match Chat</span>
        </Button>
      )}
    </div>
  );
}
