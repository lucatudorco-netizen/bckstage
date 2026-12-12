"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { ApiError } from "@/lib/api-client";
import { ToastProvider } from "@/components/app/Toast";
import { registerServiceWorker } from "@/lib/push";

/** TanStack Query for the whole app (P0). Track A may add other providers here. */
export function Providers({ children }: { children: React.ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            // Don't retry what won't change: auth, permissions, missing things, bad input.
            retry: (count, err) => !(err instanceof ApiError && err.status >= 400 && err.status < 500) && count < 2,
          },
        },
      }),
  );
  // Service worker for web push and the icon cache (public/sw.js).
  useEffect(() => {
    void registerServiceWorker();
  }, []);

  return (
    <QueryClientProvider client={client}>
      <ToastProvider>{children}</ToastProvider>
    </QueryClientProvider>
  );
}
