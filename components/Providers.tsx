"use client";

import { useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AuthProvider } from "@/lib/auth/AuthProvider";
import { FcMobilePresence } from "@/components/play/FcMobilePresence";
import { FcMobileWelcomeDialog } from "@/components/play/FcMobileWelcomeDialog";
import { Toaster } from "@/components/ui/sonner";

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: true, staleTime: 10_000 } },
      }),
  );
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <FcMobilePresence />
        {children}
        <FcMobileWelcomeDialog />
        <Toaster />
      </AuthProvider>
    </QueryClientProvider>
  );
}
