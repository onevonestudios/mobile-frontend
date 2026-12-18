"use client";

import { useEffect, useState } from "react";
import { io, type Socket } from "socket.io-client";
import { getAccessToken } from "@/lib/auth/tokenMemory";

/** Same `/matches` namespace the console uses for `room:join` / `room:chat`. */
export function useMatchRoomSocket(roomCode: string) {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    const token = getAccessToken();
    if (!token) return;

    const baseUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";
    const s = io(`${baseUrl}/matches`, {
      auth: { token },
      transports: ["websocket", "polling"],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionAttempts: 10,
    });

    setSocket(s);
    s.on("connect", () => setConnected(true));
    s.on("disconnect", () => setConnected(false));
    s.on("connect_error", () => setConnected(false));

    return () => {
      s.disconnect();
      setSocket(null);
      setConnected(false);
    };
  }, [roomCode]);

  useEffect(() => {
    if (!socket || !connected || !roomCode) return;
    socket.emit("room:join", { roomCode: roomCode.trim().toUpperCase() });
  }, [socket, connected, roomCode]);

  return { socket, connected };
}
