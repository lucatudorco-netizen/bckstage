"use client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { OnboardingAnswers } from "@bckstage/core/contracts";
import { api } from "@/lib/api-client";
import { keys } from "@/lib/queries";

/**
 * Onboarding writes that lib/queries.ts doesn't have hooks for yet.
 * Same pattern: call `api`, invalidate what changed. Candidates to move into lib/queries.ts.
 */
type AccountsBody = Parameters<typeof api.saveAccounts>[0];

export function useSaveAccounts() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: AccountsBody) => api.saveAccounts(body),
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.profile }),
  });
}

export const useAnalyze = () => useMutation({ mutationFn: () => api.analyze() });

export function useSaveAnswers() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: OnboardingAnswers) => api.saveAnswers(body),
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.me }),
  });
}
