import {
  createSourceTagAction,
  getTagAnalyticsAction,
  getTagPhonesAction,
  listSourceTagsAction,
} from "@/services/actions";
import type { ActionResult } from "@/types/actions";
import type {
  CreateSourceTagResponse,
  ListSourceTagsResponse,
  TagAnalyticsResponse,
  TagPhonesResponse,
} from "@/types/dashboard";

// Client-side facade over the server actions. The browser holds no token: authentication is the
// httpOnly session cookie, attached to the action request automatically and read on the server.
// The exported functions keep the previous signatures and error shape (`status`, `errorCode`).

async function unwrap<T>(call: Promise<ActionResult<T>>): Promise<T> {
  let result: ActionResult<T>;
  try {
    result = await call;
  } catch {
    // The middleware answers a server action without a valid session with a bare 401, which the
    // client surfaces as a thrown error. Reloading lets the middleware redirect to the sign-in.
    throw new Error("Sessão expirada ou falha de comunicação. Recarregue a página.");
  }

  if (!result.ok) {
    if (result.status === 401 && typeof window !== "undefined") {
      window.location.assign("/signin");
    }
    const error = new Error(result.message) as Error & { status?: number; errorCode?: string };
    error.status = result.status;
    error.errorCode = result.errorCode;
    throw error;
  }
  return result.data;
}

export function listSourceTags(
  params: { limit?: number; cursor?: string } = {},
): Promise<ListSourceTagsResponse> {
  return unwrap(listSourceTagsAction(params));
}

export function createSourceTag(tag: string): Promise<CreateSourceTagResponse> {
  return unwrap(createSourceTagAction(tag));
}

export function getTagAnalytics(
  tag: string,
  params: { from?: number; to?: number } = {},
): Promise<TagAnalyticsResponse> {
  return unwrap(getTagAnalyticsAction(tag, params));
}

export function getTagPhones(
  tag: string,
  params: { limit?: number; cursor?: string } = {},
): Promise<TagPhonesResponse> {
  return unwrap(getTagPhonesAction(tag, params));
}
