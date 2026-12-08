import { useApiQuery } from "../useApiQuery";

export interface ScheduleCountResponse {
  count?: number;
  total?: number;
  [key: string]: unknown;
}

export function useSchedulePendingQuery() {
  return useApiQuery<ScheduleCountResponse>({
    queryKey: ["dashboard", "schedule", "pending"],
    endpoint: "/dashboard/schedule/pending",
    method: "get",
  });
}

export function useScheduleTeamAvailabilityQuery() {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return useApiQuery<any>({
    queryKey: ["dashboard", "schedule", "team-availability"],
    endpoint: "/dashboard/schedule/team-availability",
    method: "get",
  });
}

export function useScheduleLiveTimelineQuery() {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return useApiQuery<any>({
    queryKey: ["dashboard", "schedule", "live-timeline"],
    endpoint: "/dashboard/schedule/live-timeline",
    method: "get",
  });
}

