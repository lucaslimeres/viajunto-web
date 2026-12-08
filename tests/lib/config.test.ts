import { describe, expect, it } from "vitest";
import { normalizarApiUrl } from "@/lib/config";

describe("normalizarApiUrl", () => {
  it("sem valor, a API fica indisponível", () => {
    expect(normalizarApiUrl(undefined)).toBeNull();
    expect(normalizarApiUrl("  ")).toBeNull();
  });

  it("mantém a URL completa e tira a barra do fim", () => {
    expect(normalizarApiUrl("https://api.exemplo.com/")).toBe("https://api.exemplo.com");
    expect(normalizarApiUrl("http://localhost:3333")).toBe("http://localhost:3333");
  });

  it("põe o https:// quando falta", () => {
    expect(normalizarApiUrl("viajunto-api-staging.up.railway.app")).toBe("https://viajunto-api-staging.up.railway.app");
    expect(normalizarApiUrl(" //api.exemplo.com/ ")).toBe("https://api.exemplo.com");
  });
});
