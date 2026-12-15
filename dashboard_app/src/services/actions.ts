"use server";

import { getValidAccessToken } from "@/lib/auth/session";
import type { ActionResult } from "@/types/actions";
import type {
  CreateSourceTagResponse,
  ListSourceTagsResponse,
  TagAnalyticsResponse,
  TagPhonesResponse,
} from "@/types/dashboard";

// Backend-for-frontend: the browser never holds a token. These actions read the httpOnly
// session cookie on the server, attach it as the Bearer token and call the dashboard API
// (Lambda authorizer + per-user throttling live behind it).
//
// Server actions are public endpoints, so each one authenticates the session and validates its
// own input. Paths are built from fixed strings plus validated values only.

const API_URL = process.env.NEXT_PUBLIC_DASHBOARD_API_URL ?? "";
const TAG_REGEX = /^[A-Z0-9_]{1,64}$/;
const CURSOR_REGEX = /^[A-Za-z0-9_\-=.]{1,1024}$/;
const API_TIMEOUT_MS = 28_000; // API Gateway integration limit is 29s.

type Query = Record<string, string | number | undefined>;

function failure(status: number, message: string, errorCode?: string): ActionResult<never> {
  return { ok: false, status, message, errorCode };
}

function isValidLimit(value: number | undefined): boolean {
  return value === undefined || (Number.isInteger(value) && value >= 1 && value <= 50);
}

function isValidCursor(value: string | undefined): boolean {
  return value === undefined || CURSOR_REGEX.test(value);
}

function isValidTimestamp(value: number | undefined): boolean {
  return value === undefined || (Number.isSafeInteger(value) && value >= 0);
}

async function callApi<T>(
  path: string,
  options: { method?: "GET" | "POST"; body?: unknown; query?: Query } = {},
): Promise<ActionResult<T>> {
  const accessToken = await getValidAccessToken();
  if (!accessToken) {
    return failure(401, "Sessão expirada. Faça login novamente.");
  }
  if (!API_URL) {
    console.error("[dashboard-api] NEXT_PUBLIC_DASHBOARD_API_URL is not configured");
    return failure(500, "API do dashboard não configurada.");
  }

  const url = new URL(path.replace(/^\//, ""), API_URL.endsWith("/") ? API_URL : `${API_URL}/`);
  for (const [key, value] of Object.entries(options.query ?? {})) {
    if (value !== undefined && value !== "") {
      url.searchParams.set(key, String(value));
    }
  }

  const headers: Record<string, string> = { Authorization: `Bearer ${accessToken}` };
  if (options.body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  let response: Response;
  try {
    response = await fetch(url, {
      method: options.method ?? "GET",
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      cache: "no-store",
      signal: AbortSignal.timeout(API_TIMEOUT_MS),
    });
  } catch (error) {
    console.error("[dashboard-api] request failed", error instanceof Error ? error.name : "Unknown");
    return failure(502, "Falha de comunicação com o servidor.");
  }

  let data: Record<string, unknown> = {};
  try {
    data = (await response.json()) as Record<string, unknown>;
  } catch {
    // Empty or non-JSON body.
  }

  if (!response.ok) {
    if (response.status === 403) {
      // The Lambda authorizer denied the call (e.g. a read-only operator creating a campaign).
      return failure(403, "Acesso negado.");
    }
    if (response.status === 429) {
      // Per-user throttling (token bucket) or stage throttling.
      return failure(429, "Muitas requisições. Aguarde alguns minutos e tente novamente.", "TOO_MANY_REQUESTS");
    }
    return failure(
      response.status,
      typeof data.message === "string" && data.message ? data.message : `Falha na requisição (${response.status}).`,
      typeof data.errorCode === "string" ? data.errorCode : undefined,
    );
  }
  return { ok: true, data: data as T };
}

export async function listSourceTagsAction(
  params: { limit?: number; cursor?: string } = {},
): Promise<ActionResult<ListSourceTagsResponse>> {
  if (!isValidLimit(params.limit) || !isValidCursor(params.cursor)) {
    return failure(400, "Parâmetros inválidos.", "INVALID_PARAMS");
  }
  return callApi<ListSourceTagsResponse>("/source-tags", {
    query: { limit: params.limit, cursor: params.cursor },
  });
}

export async function createSourceTagAction(tag: string): Promise<ActionResult<CreateSourceTagResponse>> {
  if (typeof tag !== "string" || !TAG_REGEX.test(tag)) {
    return failure(400, "Campanha inválida.", "INVALID_TAG");
  }
  return callApi<CreateSourceTagResponse>("/source-tags", { method: "POST", body: { tag } });
}

export async function getTagAnalyticsAction(
  tag: string,
  params: { from?: number; to?: number } = {},
): Promise<ActionResult<TagAnalyticsResponse>> {
  if (typeof tag !== "string" || !TAG_REGEX.test(tag) || !isValidTimestamp(params.from) || !isValidTimestamp(params.to)) {
    return failure(400, "Parâmetros inválidos.", "INVALID_PARAMS");
  }
  return callApi<TagAnalyticsResponse>(`/source-tags/${tag}/analytics`, {
    query: { from: params.from, to: params.to },
  });
}

export async function getTagPhonesAction(
  tag: string,
  params: { limit?: number; cursor?: string } = {},
): Promise<ActionResult<TagPhonesResponse>> {
  if (typeof tag !== "string" || !TAG_REGEX.test(tag) || !isValidLimit(params.limit) || !isValidCursor(params.cursor)) {
    return failure(400, "Parâmetros inválidos.", "INVALID_PARAMS");
  }
  return callApi<TagPhonesResponse>(`/source-tags/${tag}/phones`, {
    query: { limit: params.limit, cursor: params.cursor },
  });
}
