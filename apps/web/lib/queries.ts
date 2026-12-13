"use client";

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
  songs: ["songs"] as const,
  editSuggest: (mediaId: string, postId?: string | null) => ["edit-suggest", mediaId, postId ?? ""] as const,
};

export const useMe = () => useQuery({ queryKey: keys.me, queryFn: api.me });
export const useHome = () => useQuery({ queryKey: keys.home, queryFn: api.home });
export const useCalendar = (from: string, to: string) => useQuery({ queryKey: keys.calendar(from, to), queryFn: () => api.calendar(from, to) });
export const useProfile = (pollMs: number | false = false) => useQuery({ queryKey: keys.profile, queryFn: api.profile, refetchInterval: pollMs });
export const useTimeline = (id: string) => useQuery({ queryKey: keys.timeline(id), queryFn: () => api.timeline(id) });
export const usePlannedPost = (id: string) => useQuery({ queryKey: keys.plannedPost(id), queryFn: () => api.plannedPost(id), enabled: Boolean(id) });
export const useMedia = (kind?: MediaKind) => useQuery({ queryKey: keys.media(kind), queryFn: () => api.media(kind) });
export const useSongs = () => useQuery({ queryKey: keys.songs, queryFn: api.songs, staleTime: 5 * 60_000 });
/** Editor presets (trim, 9:16 center, text) from the AI; 15–30 s the first time, then cached on the server. */
export const useEditSuggestion = (mediaId: string, postId?: string | null) =>
  useQuery({ queryKey: keys.editSuggest(mediaId, postId), queryFn: () => api.suggestEdit({ mediaId, ...(postId ? { plannedPostId: postId } : {}) }), staleTime: Infinity, retry: false, enabled: Boolean(mediaId) });
export const useReleases = () => useQuery({ queryKey: keys.releases, queryFn: api.releases });
export const useArchive = (pollMs: number | false = false) => useQuery({ queryKey: keys.archive, queryFn: api.archive, refetchInterval: pollMs });
export const useAnalytics = () => useQuery({ queryKey: keys.analytics, queryFn: api.analytics });
export const useNotifications = () => useQuery({ queryKey: keys.notifications, queryFn: api.notifications });
export const useNotificationSettings = () => useQuery({ queryKey: keys.notificationSettings, queryFn: api.notificationSettings });
export const useRoster = () => useQuery({ queryKey: keys.roster, queryFn: api.roster });
export const useLabelArtist = (id: string) => useQuery({ queryKey: keys.labelArtist(id), queryFn: () => api.labelArtist(id) });
export const useInvites = () => useQuery({ queryKey: keys.invites, queryFn: api.invites });
export const useInviteInfo = (id: string) => useQuery({ queryKey: keys.inviteInfo(id), queryFn: () => api.inviteInfo(id), retry: false });

export const useJob = (id: string | null | undefined) =>
  useQuery({
    queryKey: keys.job(id ?? "none"),
    queryFn: () => api.job(id!),
    enabled: Boolean(id),
    refetchInterval: (q) => (q.state.data && ["done", "failed", "needs_input"].includes(q.state.data.status) ? false : 1500),
  });

function useInvalidate() {
  const qc = useQueryClient();
  return (...queryKeys: readonly (readonly unknown[])[]) => Promise.all(queryKeys.map((queryKey) => qc.invalidateQueries({ queryKey })));
}

export function useJuryLogin() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: api.jury, onSuccess: () => qc.clear() });
}

export function useLogout() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: api.logout, onSettled: () => qc.clear() });
}

export function useSaveAccounts() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (body: Parameters<typeof api.saveAccounts>[0]) => api.saveAccounts(body),
    onSuccess: () => invalidate(keys.profile),
  });
}

export function useSyncAccounts() {
  const invalidate = useInvalidate();
  return useMutation({ mutationFn: () => api.syncAccounts(), onSuccess: () => invalidate(keys.profile) });
}

export const useAnalyze = () => useMutation({ mutationFn: () => api.analyze() });

export function useSaveAnswers() {
  const invalidate = useInvalidate();
  return useMutation({ mutationFn: (body: OnboardingAnswers) => api.saveAnswers(body), onSuccess: () => invalidate(keys.me, keys.profile) });
}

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

export function useAttachMedia() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: ({ postId, mediaId }: { postId: string; mediaId: string }) => api.patchPlannedPost(postId, { mediaIds: [mediaId] }),
    onSuccess: (post) => invalidate(keys.plannedPost(post.id), keys.home, ["calendar"], ["media"]),
  });
}

export const useImportArchive = () => useMutation({ mutationFn: () => api.importArchive() });
export const useRefresh = () => useMutation({ mutationFn: (body: RefreshRequest) => api.refresh(body) });
export const useMakeClip = () => useMutation({ mutationFn: (plannedPostId: string) => api.makeClip(plannedPostId) });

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
