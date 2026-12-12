"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Suspense, useEffect, useState } from "react";
import { ApiError } from "@/lib/api-client";
import { ToastProvider } from "@/components/app/Toast";
import { registerServiceWorker } from "@/lib/push";
import { useNavTracker } from "@/lib/nav";

export function Providers({ children }: { children: React.ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            retry: (count, err) => !(err instanceof ApiError && err.status >= 400 && err.status < 500) && count < 2,
          },
        },
      }),
  );
  useEffect(() => {
    void registerServiceWorker();
  }, []);

  return (
    <QueryClientProvider client={client}>
      <ToastProvider>{children}</ToastProvider>
      <Suspense fallback={null}>
        <NavTracker />
      </Suspense>
    </QueryClientProvider>
  );
}

function NavTracker() {
  useNavTracker();
  return null;
}
