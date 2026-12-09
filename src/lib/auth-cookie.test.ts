import { test } from "node:test";
import assert from "node:assert/strict";
import { usesSecureSessionCookie, sessionTokenCookie } from "./auth";

function withEnv(env: Record<string, string | undefined>, fn: () => void) {
  const saved: Record<string, string | undefined> = {};
  for (const k of Object.keys(env)) {
    saved[k] = process.env[k];
    if (env[k] === undefined) delete process.env[k];
    else process.env[k] = env[k];
  }
  try {
    fn();
  } finally {
    for (const k of Object.keys(saved)) {
      if (saved[k] === undefined) delete process.env[k];
      else process.env[k] = saved[k];
    }
  }
}

test("https NEXTAUTH_URL => Secure cookie", () => {
  withEnv({ NEXTAUTH_URL: "https://sales.example.com", VERCEL: undefined }, () => {
    assert.equal(usesSecureSessionCookie(), true);
    assert.equal(sessionTokenCookie().name, "__Secure-next-auth.session-token");
  });
});

test("http NEXTAUTH_URL => plain cookie (internal network deployments)", () => {
  withEnv({ NEXTAUTH_URL: "http://10.0.0.5:3000", VERCEL: "1" }, () => {
    assert.equal(usesSecureSessionCookie(), false);
  });
});

test("missing NEXTAUTH_URL on Vercel => Secure cookie", () => {
  withEnv({ NEXTAUTH_URL: undefined, VERCEL: "1" }, () => {
    assert.equal(usesSecureSessionCookie(), true);
  });
});

test("missing NEXTAUTH_URL locally => plain cookie", () => {
  withEnv({ NEXTAUTH_URL: undefined, VERCEL: undefined }, () => {
    assert.equal(usesSecureSessionCookie(), false);
  });
});
