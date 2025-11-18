"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";

export function QueryProvider({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 5 * 60 * 1000, // 5 minutos - dados considerados frescos
            gcTime: 15 * 60 * 1000, // 15 minutos - tempo de retenção em cache
            refetchOnWindowFocus: false, // não refetch ao focar janela
            refetchOnReconnect: true, // refetch ao reconectar internet
            retry: 2, // tenta 2 vezes antes de falhar
            retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000), // delay exponencial
            networkMode: 'offlineFirst', // prioriza cache quando offline
          },
          mutations: {
            retry: 1, // mutations tentam 1 vez
            networkMode: 'online', // mutations apenas online
          },
        },
      })
  );

  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
