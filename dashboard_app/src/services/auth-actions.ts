"use server";

import {
  CognitoError,
  globalSignOut,
  initiatePasswordAuth,
  respondToChallenge,
  type CognitoAuthResponse,
} from "@/lib/auth/cognito";
import {
  clearChallengeCookie,
  clearSessionCookies,
  readChallengeCookie,
  readSessionCookies,
  setChallengeCookie,
  setSessionCookies,
} from "@/lib/auth/cookies";
import type { SignInStep } from "@/types/actions";

// Sign-in runs entirely on the server: the browser only ever sees the step to render next. The
// password goes browser -> this server -> Cognito, and the resulting tokens go straight into
// httpOnly cookies, so no token is ever readable by client-side JavaScript.

const EMAIL_REGEX = /^[^\s@]{1,64}@[^\s@]{1,255}$/;
const CODE_REGEX = /^\d{6}$/;
// Allowed attribute names the user may be asked to supply at first sign-in. `email` is excluded:
// it is the username alias, already set, and resending it errors ("Cannot modify an already
// provided email"). `phone_number` validated as E.164.
const ALLOWED_NEW_PASSWORD_ATTRS = new Set(["phone_number"]);
const E164_REGEX = /^\+[1-9]\d{6,14}$/;

// Cognito sends requiredAttributes as a JSON string of entries like "userAttribute.phone_number".
// Normalise to bare attribute names, keep only the ones we allow the user to provide here.
function parseRequiredAttributes(raw: string | undefined): string[] {
  if (!raw) {
    return [];
  }
  try {
    const list = JSON.parse(raw) as unknown;
    if (!Array.isArray(list)) {
      return [];
    }
    return list
      .filter((entry): entry is string => typeof entry === "string")
      .map((entry) => entry.replace(/^userAttribute\./, ""))
      .filter((name) => ALLOWED_NEW_PASSWORD_ATTRS.has(name));
  } catch {
    return [];
  }
}

type Context = "credentials" | "challenge";

const GENERIC_ERROR = "Falha na autenticação. Tente novamente.";
const SESSION_EXPIRED = "Sessão de login expirada. Informe suas credenciais novamente.";

// R05: the same message for an unknown account and a wrong password.
function mapError(error: unknown, context: Context): SignInStep {
  const code = error instanceof CognitoError ? error.code : "Unknown";
  // Only the error class is logged: never credentials, tokens, session strings or the e-mail.
  console.error("[dashboard-auth]", context, code);

  switch (code) {
    case "NotAuthorizedException":
    case "UserNotFoundException":
      return context === "credentials"
        ? { status: "ERROR", message: "E-mail ou senha inválidos." }
        : { status: "ERROR", message: SESSION_EXPIRED, restart: true };
    case "CodeMismatchException":
    case "ExpiredCodeException":
      return { status: "ERROR", message: "Código inválido ou expirado." };
    case "InvalidPasswordException":
      // Genuine password-policy failure (missing symbol/number/case, too short).
      return {
        status: "ERROR",
        message: "A nova senha não atende aos requisitos de segurança (mínimo 8 caracteres, com maiúscula, minúscula, número e símbolo).",
      };
    case "InvalidParameterException":
      // NOT a password problem. Cognito throws this on NEW_PASSWORD_REQUIRED when a required
      // user attribute is missing from the challenge response ("Invalid attributes given, X is
      // missing"). Surface a clear message instead of blaming the password, and keep the raw
      // detail for the operator logs.
      return {
        status: "ERROR",
        message: "Não foi possível concluir o cadastro: faltam dados obrigatórios do usuário. Contate o administrador.",
      };
    case "TooManyRequestsException":
    case "LimitExceededException":
      return {
        status: "ERROR",
        message: "Muitas tentativas. Aguarde alguns minutos e tente novamente.",
      };
    case "PasswordResetRequiredException":
    case "UserNotConfirmedException":
      return {
        status: "ERROR",
        message: "Não foi possível entrar com esta conta. Contate o administrador.",
      };
    default:
      return { status: "ERROR", message: GENERIC_ERROR };
  }
}

async function handleAuthResponse(
  username: string,
  response: CognitoAuthResponse,
): Promise<SignInStep> {
  const auth = response.AuthenticationResult;
  if (auth?.AccessToken) {
    await setSessionCookies({
      accessToken: auth.AccessToken,
      refreshToken: auth.RefreshToken,
      idToken: auth.IdToken,
      expiresIn: auth.ExpiresIn,
    });
    await clearChallengeCookie();
    return { status: "AUTHENTICATED" };
  }

  const challenge = response.ChallengeName;
  if ((challenge === "NEW_PASSWORD_REQUIRED" || challenge === "SMS_MFA") && response.Session) {
    // On NEW_PASSWORD_REQUIRED, Cognito lists any still-missing required attributes in
    // ChallengeParameters.requiredAttributes (e.g. '["userAttribute.phone_number"]'). They must
    // be supplied with the new password or the challenge fails with InvalidParameterException.
    // email is the username alias and is already set, so it never appears here (and resending it
    // would throw "Cannot modify an already provided email"). We log what Cognito asked for so an
    // operator can see whether an admin-created user is missing a required attribute.
    const requiredAttributes = parseRequiredAttributes(response.ChallengeParameters?.requiredAttributes);
    if (challenge === "NEW_PASSWORD_REQUIRED") {
      console.info("[dashboard-auth] NEW_PASSWORD_REQUIRED requiredAttributes:", JSON.stringify(requiredAttributes));
    }
    await setChallengeCookie({
      challenge,
      // The challenge response must carry the canonical username Cognito returned.
      username: response.ChallengeParameters?.USER_ID_FOR_SRP ?? username,
      session: response.Session,
      requiredAttributes,
    });
    return challenge === "SMS_MFA"
      ? { status: "SMS_MFA", destination: response.ChallengeParameters?.CODE_DELIVERY_DESTINATION }
      : { status: "NEW_PASSWORD_REQUIRED", requiredAttributes };
  }

  // MFA_SETUP and any other challenge: the account is not usable until an administrator fixes it
  // (for SMS MFA the phone number must be verified when the user is created).
  console.error("[dashboard-auth] unsupported challenge", challenge ?? "none");
  return {
    status: "ERROR",
    message: "Não foi possível concluir o login. Contate o administrador.",
  };
}

export async function signInAction(input: { email: string; password: string }): Promise<SignInStep> {
  const email = typeof input?.email === "string" ? input.email.trim().toLowerCase() : "";
  const password = typeof input?.password === "string" ? input.password : "";

  if (!EMAIL_REGEX.test(email) || email.length > 254 || password.length < 1 || password.length > 256) {
    return { status: "ERROR", message: "E-mail ou senha inválidos." };
  }

  try {
    await clearChallengeCookie();
    return await handleAuthResponse(email, await initiatePasswordAuth(email, password));
  } catch (error) {
    return mapError(error, "credentials");
  }
}

export async function completeNewPasswordAction(input: {
  newPassword: string;
  attributes?: Record<string, string>;
}): Promise<SignInStep> {
  const newPassword = typeof input?.newPassword === "string" ? input.newPassword : "";
  if (newPassword.length < 8 || newPassword.length > 256) {
    return { status: "ERROR", message: "A nova senha não atende aos requisitos de segurança." };
  }

  const state = await readChallengeCookie();
  if (!state || state.challenge !== "NEW_PASSWORD_REQUIRED") {
    return { status: "ERROR", message: SESSION_EXPIRED, restart: true };
  }

  // Supply only the attributes Cognito actually asked for (recorded on the challenge). Validate
  // each server-side and never send one that was not requested.
  const required = state.requiredAttributes ?? [];
  const attributeResponses: Record<string, string> = {};
  for (const name of required) {
    const value = input?.attributes?.[name]?.trim() ?? "";
    if (name === "phone_number" && !E164_REGEX.test(value)) {
      return { status: "ERROR", message: "Informe um telefone válido no formato internacional (ex.: +5535999999999)." };
    }
    if (!value) {
      return { status: "ERROR", message: "Preencha todos os dados obrigatórios." };
    }
    attributeResponses[`userAttributes.${name}`] = value;
  }

  try {
    return await handleAuthResponse(
      state.username,
      await respondToChallenge({
        challengeName: "NEW_PASSWORD_REQUIRED",
        session: state.session,
        responses: { USERNAME: state.username, NEW_PASSWORD: newPassword, ...attributeResponses },
      }),
    );
  } catch (error) {
    return mapError(error, "challenge");
  }
}

export async function confirmMfaAction(input: { code: string }): Promise<SignInStep> {
  const code = typeof input?.code === "string" ? input.code.trim() : "";
  if (!CODE_REGEX.test(code)) {
    return { status: "ERROR", message: "Informe o código de 6 dígitos." };
  }

  const state = await readChallengeCookie();
  if (!state || state.challenge !== "SMS_MFA") {
    return { status: "ERROR", message: SESSION_EXPIRED, restart: true };
  }

  try {
    return await handleAuthResponse(
      state.username,
      await respondToChallenge({
        challengeName: "SMS_MFA",
        session: state.session,
        responses: { USERNAME: state.username, SMS_MFA_CODE: code },
      }),
    );
  } catch (error) {
    return mapError(error, "challenge");
  }
}

// R12: server-side termination. GlobalSignOut revokes the refresh tokens in Cognito; the cookies
// are cleared regardless of whether the revoke call succeeded.
export async function signOutAction(): Promise<{ ok: true }> {
  const { accessToken } = await readSessionCookies();
  if (accessToken) {
    try {
      await globalSignOut(accessToken);
    } catch (error) {
      console.error("[dashboard-auth] signOut", error instanceof CognitoError ? error.code : "Unknown");
    }
  }
  await clearSessionCookies();
  return { ok: true };
}
