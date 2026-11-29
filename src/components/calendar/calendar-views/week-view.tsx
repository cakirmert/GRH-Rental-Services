"use client"

import { eachDayOfInterval, endOfWeek, startOfWeek } from "date-fns"
import { useCalendar } from "../calendar-provider"
import { CalendarQueryState } from "../calendar-query-state"
import { TimeGrid } from "./time-grid"
import { useTRPC } from "@/utils/trpc"
import { calendarWeekOptions } from "../calendar-utils"

import { useQuery } from "@tanstack/react-query"

export function WeekView() {
  const trpc = useTRPC()
  const { currentDate } = useCalendar()
  const start = startOfWeek(currentDate, calendarWeekOptions)
  const end = endOfWeek(currentDate, calendarWeekOptions)
  const {
    data: bookings = [],
    isPending,
    isError,
    refetch,
  } = useQuery(trpc.bookings.getBookings.queryOptions({ start, end }))
  if (isPending || isError)
    return (
      <CalendarQueryState
        loading={isPending}
        error={isError}
        retry={() => {
          void refetch()
        }}
      />
    )
  return <TimeGrid days={eachDayOfInterval({ start, end })} bookings={bookings} />
}
