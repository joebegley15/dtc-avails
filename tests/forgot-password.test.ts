import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { requestPasswordReset } from "@/app/forgot-password/actions";
import { resetPasswordWithToken } from "@/app/reset-password/[token]/actions";
import { hashResetToken } from "@/lib/password-reset";
import { executedMatching, onSql } from "./helpers/fake-db";
import { redirectOf } from "./helpers/fake-session";

function form(fields: Record<string, string>): FormData {
  const data = new FormData();
  for (const [k, v] of Object.entries(fields)) data.set(k, v);
  return data;
}

const fetchMock = vi.fn();

beforeEach(() => {
  process.env.RESEND_API_KEY = "test-key";
  process.env.RESEND_EMAIL_DOMAIN = "mail.example.com";
  process.env.APP_URL = "https://avails.example";
  fetchMock.mockReset().mockResolvedValue(new Response("{}", { status: 200 }));
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
  delete process.env.APP_URL;
});

describe("requestPasswordReset", () => {
  it("emails a link whose token is stored only as a hash", async () => {
    onSql((q) =>
      q.text.includes("from users") ? [{ id: 7, name: "Ann", email: "ann@example.com" }] : []
    );

    const result = await requestPasswordReset({}, form({ email: " Ann@Example.com " }));

    expect(result).toEqual({ sent: true });
    expect(fetchMock).toHaveBeenCalledOnce();
    const body = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(body.to).toEqual(["ann@example.com"]);
    expect(body.from).toBe("Texahoma Avails <no-reply@mail.example.com>");
    const token = body.text.match(/\/reset-password\/([A-Za-z0-9_-]+)/)[1];
    expect(body.text).toContain(`https://avails.example/reset-password/${token}`);

    const [insert] = executedMatching("insert into password_resets");
    expect(insert.values[0]).toBe(hashResetToken(token));
    expect(insert.values).not.toContain(token);
  });

  it("gives the same answer for an unknown email and sends nothing", async () => {
    const result = await requestPasswordReset({}, form({ email: "nobody@example.com" }));
    expect(result).toEqual({ sent: true });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(executedMatching("insert into password_resets")).toHaveLength(0);
  });

  it("sends nothing while a recent link exists", async () => {
    onSql((q) => {
      if (q.text.includes("from users")) return [{ id: 7, name: "Ann", email: "ann@example.com" }];
      if (q.text.includes("from password_resets")) return [{ "?column?": 1 }];
      return [];
    });
    expect(await requestPasswordReset({}, form({ email: "ann@example.com" }))).toEqual({ sent: true });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("resetPasswordWithToken", () => {
  it("rejects a weak password before touching the token", async () => {
    const result = await resetPasswordWithToken("tok", {}, form({ password: "short", confirm: "short" }));
    expect(result.error).toMatch(/at least 8/);
    expect(executedMatching("password_resets")).toHaveLength(0);
  });

  it("reports an expired or used link", async () => {
    const result = await resetPasswordWithToken(
      "tok",
      {},
      form({ password: "brandnew123", confirm: "brandnew123" })
    );
    expect(result).toEqual({ expired: true });
    expect(executedMatching("update users")).toHaveLength(0);
  });

  it("sets the password, retires links, and signs the user in", async () => {
    onSql((q) => {
      if (q.text.includes("returning user_id")) return [{ user_id: 7 }];
      if (q.text.includes("update users")) return [{ role: "comic" }];
      return [];
    });

    const url = await redirectOf(() =>
      resetPasswordWithToken("tok", {}, form({ password: "brandnew123", confirm: "brandnew123" }))
    );

    expect(url).toBe("/avails");
    const [claim] = executedMatching("update password_resets set used_at", "token_hash");
    expect(claim.values).toEqual([hashResetToken("tok")]);
    const [update] = executedMatching("update users", "must_change_password = false", "access_token = null");
    expect(update.values[1]).toBe(7);
  });
});
