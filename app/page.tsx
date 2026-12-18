"use client";

import { useQuery } from "@tanstack/react-query";
import { Landing } from "@/components/play/Landing";
import { fcMobileApi } from "@/lib/api/endpoints";
import { useAuth } from "@/lib/auth/AuthProvider";

export default function HomePage() {
  const { user } = useAuth();
  const pricing = useQuery({ queryKey: ["fc-mobile", "pricing"], queryFn: fcMobileApi.pricing });
  return <Landing signedIn={!!user} pricing={pricing.data} />;
}
