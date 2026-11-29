import { useEffect, useState } from "react"
import { useTRPC } from "@/utils/trpc"

import { useQuery } from "@tanstack/react-query"

/**
 * Hook that manages notification fetching with visibility-based optimization
 * @returns tRPC query result for notifications
 */
export function useNotifications() {
  const trpc = useTRPC()
  const [visible, setVisible] = useState(
    typeof document === "undefined" ? true : document.visibilityState === "visible",
  )

  const query = useQuery(
    trpc.notifications.getAll.queryOptions(undefined, {
      refetchInterval: 60000,
      refetchOnWindowFocus: false,
      refetchOnReconnect: false,
      enabled: visible,
    }),
  )

  useEffect(() => {
    const handleVisibility = () => {
      const isVisible = document.visibilityState === "visible"
      setVisible(isVisible)
      if (isVisible) {
        query.refetch()
      }
    }
    document.addEventListener("visibilitychange", handleVisibility)
    return () => document.removeEventListener("visibilitychange", handleVisibility)
  }, [query])

  return query
}
