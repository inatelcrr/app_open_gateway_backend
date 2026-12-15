import { createRemoteJWKSet, jwtVerify, type JWTPayload, type JWTVerifyGetKey } from "jose";
import { CLIENT_ID, ISSUER, JWKS_URL } from "./config";

// Lazily created so importing this module never touches the network or the environment at
// build time (Next evaluates server modules while collecting page data).
let remoteJwks: JWTVerifyGetKey | undefined;

function getRemoteJwks(): JWTVerifyGetKey {
  remoteJwks ??= createRemoteJWKSet(new URL(JWKS_URL));
  return remoteJwks;
}

// Same checks as the web_app middleware (signature via the pool JWKS, issuer, token_use and
// client_id), with the algorithm pinned to what Cognito signs with. `keys` is injectable so the
// verification can be exercised without the network.
export async function verifyAccessToken(
  token: string,
  keys: JWTVerifyGetKey = getRemoteJwks(),
): Promise<JWTPayload> {
  const { payload } = await jwtVerify(token, keys, {
    issuer: ISSUER,
    algorithms: ["RS256"],
    requiredClaims: ["token_use", "client_id", "exp", "sub"],
  });

  if (payload.token_use !== "access") {
    throw new Error("Invalid token_use");
  }
  if (payload.client_id !== CLIENT_ID) {
    throw new Error("Invalid client_id");
  }
  return payload;
}
