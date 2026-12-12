"use client";
import { useMutation } from "@tanstack/react-query";
import type { PublishRequestBody } from "@bckstage/core/contracts";
import { api } from "@/lib/api-client";

/**
 * Publish with the request body (TikTok consent). `usePublish` in lib/queries
 * sends no body, which the API refuses whenever TikTok is selected.
 */
export const usePublishPost = (id: string) => useMutation({ mutationFn: (body: PublishRequestBody) => api.publish(id, body) });
