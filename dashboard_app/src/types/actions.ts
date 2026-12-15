// Result shapes returned by server actions. Kept out of the 'use server' modules because those
// may only export async functions.

export type ActionResult<T> =
  | { ok: true; data: T }
  | { ok: false; status: number; message: string; errorCode?: string };

export type SignInStep =
  | { status: "AUTHENTICATED" }
  // requiredAttributes: extra user attributes Cognito demands with the new password (e.g.
  // "phone_number"); empty for the common case where everything is already set.
  | { status: "NEW_PASSWORD_REQUIRED"; requiredAttributes: string[] }
  | { status: "SMS_MFA"; destination?: string }
  // `restart` means the in-progress challenge is no longer usable and the user must start over.
  | { status: "ERROR"; message: string; restart?: boolean };
