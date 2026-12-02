import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET as getAudit } from "@/app/api/audit/route";
import { GET as getConfig } from "@/app/api/config/route";
import { POST as postPayment } from "@/app/api/payments/route";
import { GET as getUser } from "@/app/api/users/[id]/route";
import { POST as postUser } from "@/app/api/users/route";
import { createTranslator } from "@/lib/i18n";
import { scenarios } from "@/lib/scenarios";

const t = createTranslator("en");

// The scenarios call fetch with relative URLs, so point fetch at the real route handlers.
beforeEach(() => {
  vi.stubGlobal("fetch", async (input: string, init?: RequestInit) => {
    const url = new URL(input, "http://localhost");
    const request = new Request(url, init);
    const user = url.pathname.match(/^\/api\/users\/(\d+)$/);

    if (url.pathname === "/api/users") return postUser(request);
    if (user) return getUser(request, { params: Promise.resolve({ id: user[1] as string }) });
    if (url.pathname === "/api/payments") return postPayment(request);
    if (url.pathname === "/api/audit") return getAudit();
    if (url.pathname === "/api/config") return getConfig();
    throw new Error(`No route for ${url.pathname}`);
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("demo scenarios", () => {
  it.each(scenarios.filter((scenario) => scenario.id !== "E"))("scenario $id passes", async (scenario) => {
    const result = await scenario.run(t);

    expect(result.steps.join("\n")).not.toContain("✗");
    expect(result.outcome).toBe("passed");
  });

  it("scenario E is skipped when crash simulation is off", async () => {
    const result = await scenarios.find((scenario) => scenario.id === "E")!.run(t);

    expect(result.outcome).toBe("skipped");
  });

  it("scenario E passes when crash simulation is on", async () => {
    vi.stubEnv("ENABLE_CHAOS", "1");

    const result = await scenarios.find((scenario) => scenario.id === "E")!.run(t);

    expect(result.steps.join("\n")).not.toContain("✗");
    expect(result.outcome).toBe("passed");
  });

  it("writes its steps in French when asked", async () => {
    const scenario = scenarios.find((candidate) => candidate.id === "A")!;

    const result = await scenario.run(createTranslator("fr"));

    expect(result.steps.join("\n")).toContain("Le solde est maintenant de");
  });
});
