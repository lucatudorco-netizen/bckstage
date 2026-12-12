"use client";

/**
 * TanStack Query hooks, one per resource. Screens use these, never fetch().
 * Mutations invalidate what they change, so screens refresh on their own.
 */
import { useCallback } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { CreateTimelineRequest, DecisionRequest, MediaKind, NotificationSettings, OnboardingAnswers, PlannedPostPatch, ProfilePatch, RefreshRequest } from "@bckstage/core/contracts";
import { api } from "./api-client";

export const keys = {
  me: ["me"] as const,
  home: ["home"] as const,
  calendar: (from: string, to: string) => ["calendar", from, to] as const,
  profile: ["profile"] as const,
  timeline: (id: string) => ["timeline", id] as const,
  plannedPost: (id: string) => ["planned-post", id] as const,
  media: (kind?: MediaKind) => ["media", kind ?? "all"] as const,
  analytics: ["analytics"] as const,
  notifications: ["notifications"] as const,
  notificationSettings: ["notification-settings"] as const,
  roster: ["roster"] as const,
  labelArtist: (id: string) => ["label-artist", id] as const,
  invites: ["invites"] as const,
  inviteInfo: (id: string) => ["invite-info", id] as const,
  job: (id: string) => ["job", id] as const,
  archive: ["archive"] as const,
  releases: ["releases"] as const,
};

// ---------- Reads
export const useMe = () => useQuery({ queryKey: keys.me, queryFn: api.me });
export const useHome = () => useQuery({ queryKey: keys.home, queryFn: api.home });
export const useCalendar = (from: string, to: string) => useQuery({ queryKey: keys.calendar(from, to), queryFn: () => api.calendar(from, to) });
/** `pollMs` keeps it fresh while a job rewrites the rider in the background. */
export const useProfile = (pollMs: number | false = false) => useQuery({ queryKey: keys.profile, queryFn: api.profile, refetchInterval: pollMs });
export const useTimeline = (id: string) => useQuery({ queryKey: keys.timeline(id), queryFn: () => api.timeline(id) });
/** An empty id waits (no request): screens that may or may not have a post. */
export const usePlannedPost = (id: string) => useQuery({ queryKey: keys.plannedPost(id), queryFn: () => api.plannedPost(id), enabled: Boolean(id) });
export const useMedia = (kind?: MediaKind) => useQuery({ queryKey: keys.media(kind), queryFn: () => api.media(kind) });
export const useReleases = () => useQuery({ queryKey: keys.releases, queryFn: api.releases });
/** `pollMs` keeps the list fresh while an import downloads items. */
export const useArchive = (pollMs: number | false = false) => useQuery({ queryKey: keys.archive, queryFn: api.archive, refetchInterval: pollMs });
export const useAnalytics = () => useQuery({ queryKey: keys.analytics, queryFn: api.analytics });
export const useNotifications = () => useQuery({ queryKey: keys.notifications, queryFn: api.notifications });
export const useNotificationSettings = () => useQuery({ queryKey: keys.notificationSettings, queryFn: api.notificationSettings });
export const useRoster = () => useQuery({ queryKey: keys.roster, queryFn: api.roster });
export const useLabelArtist = (id: string) => useQuery({ queryKey: keys.labelArtist(id), queryFn: () => api.labelArtist(id) });
export const useInvites = () => useQuery({ queryKey: keys.invites, queryFn: api.invites });
/** Public: who sent the invite and whether it still works. A 404 won't fix itself, so no retries. */
export const useInviteInfo = (id: string) => useQuery({ queryKey: keys.inviteInfo(id), queryFn: () => api.inviteInfo(id), retry: false });

/** Polls a long job every 1.5 s until it is done, failed or waiting for the artist. */
export const useJob = (id: string | null | undefined) =>
  useQuery({
    queryKey: keys.job(id ?? "none"),
    queryFn: () => api.job(id!),
    enabled: Boolean(id),
    refetchInterval: (q) => (q.state.data && ["done", "failed", "needs_input"].includes(q.state.data.status) ? false : 1500),
  });

// ---------- Writes
function useInvalidate() {
  const qc = useQueryClient();
  return (...queryKeys: readonly (readonly unknown[])[]) => Promise.all(queryKeys.map((queryKey) => qc.invalidateQueries({ queryKey })));
}

export function useDemoLogin() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: api.demo, onSuccess: () => qc.clear() });
}

/** Ends the session and drops every cached query, even when the request fails (offline). */
export function useLogout() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: api.logout, onSettled: () => qc.clear() });
}

// ---------- Onboarding
export function useSaveAccounts() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (body: Parameters<typeof api.saveAccounts>[0]) => api.saveAccounts(body),
    onSuccess: () => invalidate(keys.profile),
  });
}

/** Back from the connect provider: read what it actually connected. */
export function useSyncAccounts() {
  const invalidate = useInvalidate();
  return useMutation({ mutationFn: () => api.syncAccounts(), onSuccess: () => invalidate(keys.profile) });
}

export const useAnalyze = () => useMutation({ mutationFn: () => api.analyze() });

export function useSaveAnswers() {
  const invalidate = useInvalidate();
  return useMutation({ mutationFn: (body: OnboardingAnswers) => api.saveAnswers(body), onSuccess: () => invalidate(keys.me, keys.profile) });
}

/** A job that rewrote the rider just finished: drop the cached artist so every screen reads the new one. */
export function useRefreshArtist() {
  const qc = useQueryClient();
  return useCallback(() => Promise.all([keys.profile, keys.me, keys.home].map((queryKey) => qc.invalidateQueries({ queryKey }))), [qc]);
}

export function usePatchProfile() {
  const invalidate = useInvalidate();
  return useMutation({ mutationFn: (body: ProfilePatch) => api.patchProfile(body), onSuccess: () => invalidate(keys.profile) });
}

export function useCreateTimeline() {
  return useMutation({ mutationFn: (body: CreateTimelineRequest) => api.createTimeline(body) });
}

export function useAnswerTimeline(id: string) {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (answers: { questionId: string; answer: string }[]) => api.answerTimeline(id, answers),
    onSuccess: () => invalidate(keys.timeline(id)),
  });
}

export function useAcceptAll(id: string) {
  const invalidate = useInvalidate();
  return useMutation({ mutationFn: () => api.acceptAll(id), onSuccess: () => invalidate(keys.timeline(id), keys.home, ["calendar"]) });
}

export function useDecision(timelineId?: string) {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: ({ id, ...body }: DecisionRequest & { id: string }) => api.decide(id, body),
    onSuccess: (post) => invalidate(keys.plannedPost(post.id), ...(timelineId ? [keys.timeline(timelineId)] : []), keys.profile),
  });
}

export function useReschedule() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: ({ id, date }: { id: string; date: string }) => api.reschedule(id, date),
    onSuccess: (post) => invalidate(keys.plannedPost(post.id), keys.home, ["calendar"]),
  });
}

export function usePatchPlannedPost(id: string) {
  const invalidate = useInvalidate();
  return useMutation({ mutationFn: (body: PlannedPostPatch) => api.patchPlannedPost(id, body), onSuccess: () => invalidate(keys.plannedPost(id), keys.home) });
}

export function useUpload(plannedPostId?: string) {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (file: File) => api.upload(file, plannedPostId),
    onSuccess: () => invalidate(["media"], ...(plannedPostId ? [keys.plannedPost(plannedPostId), keys.home] : [])),
  });
}

export const useCaption = (id: string) => useMutation({ mutationFn: () => api.caption(id) });
export const usePublish = (id: string) => useMutation({ mutationFn: () => api.publish(id) });
export const useShorts = () => useMutation({ mutationFn: (mediaId: string) => api.shorts(mediaId) });
export const useEdit = () => useMutation({ mutationFn: api.edit });
export const useCover = () => useMutation({ mutationFn: ({ releaseId, mood }: { releaseId: string; mood: string[] }) => api.cover(releaseId, mood) });

/** Puts one file on a planned post (replacing what was there): a refresh clip, a suggestion. */
export function useAttachMedia() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: ({ postId, mediaId }: { postId: string; mediaId: string }) => api.patchPlannedPost(postId, { mediaIds: [mediaId] }),
    onSuccess: (post) => invalidate(keys.plannedPost(post.id), keys.home, ["calendar"], ["media"]),
  });
}

export const useImportArchive = () => useMutation({ mutationFn: () => api.importArchive() });
export const useRefresh = () => useMutation({ mutationFn: (body: RefreshRequest) => api.refresh(body) });

export function useUploadArchive() {
  const invalidate = useInvalidate();
  return useMutation({ mutationFn: (file: File) => api.uploadArchive(file, file.name.replace(/\.[^.]+$/, "")), onSuccess: () => invalidate(keys.archive, ["media"]) });
}

export function useMarkRead() {
  const invalidate = useInvalidate();
  return useMutation({ mutationFn: (id: string) => api.markRead(id), onSuccess: () => invalidate(keys.notifications) });
}

export function usePatchNotificationSettings() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (body: Partial<NotificationSettings>) => api.patchNotificationSettings(body),
    onSuccess: () => invalidate(keys.notificationSettings),
  });
}

export function useInvite() {
  const invalidate = useInvalidate();
  return useMutation({ mutationFn: (email?: string) => api.invite(email), onSuccess: () => invalidate(keys.invites) });
}
