"use client";
import { useMutation } from "@tanstack/react-query";
import type { PublishRequestBody } from "@bckstage/core/contracts";
import { api } from "@/lib/api-client";

export const usePublishPost = (id: string) => useMutation({ mutationFn: (body: PublishRequestBody) => api.publish(id, body) });
