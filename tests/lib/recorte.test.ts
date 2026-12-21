import { describe, expect, it } from "vitest";
import { centro, escalaNoQuadro, mudarZoom, prender, recorteDaFoto } from "@/lib/recorte";

// Foto deitada de 1200 × 800 num quadro de 300 px.
const L = 1200;
const A = 800;
const Q = 300;

describe("recorte da foto de perfil (decisão 45)", () => {
  it("começa no meio, com o lado menor enchendo o quadro", () => {
    const e = escalaNoQuadro(L, A, Q, 1);
    expect(e).toBeCloseTo(0.375);
    const p = centro(L, A, Q, e);
    expect(p).toEqual({ x: -75, y: 0 });
    expect(recorteDaFoto(p, L, A, Q, e)).toEqual({ x: 200, y: 0, lado: 800 });
  });

  it("não deixa a foto sair do quadro", () => {
    const e = escalaNoQuadro(L, A, Q, 1);
    expect(prender({ x: 50, y: 20 }, L, A, Q, e)).toEqual({ x: 0, y: 0 });
    expect(prender({ x: -999, y: -999 }, L, A, Q, e)).toEqual({ x: -150, y: 0 });
    expect(recorteDaFoto({ x: -150, y: 0 }, L, A, Q, e)).toEqual({ x: 400, y: 0, lado: 800 });
  });

  it("o zoom aproxima mantendo o meio do quadro", () => {
    const antes = escalaNoQuadro(L, A, Q, 1);
    const depois = escalaNoQuadro(L, A, Q, 2);
    const p = mudarZoom(centro(L, A, Q, antes), L, A, Q, antes, depois);
    const r = recorteDaFoto(p, L, A, Q, depois);
    expect(r.lado).toBe(400);
    expect(r.x + r.lado / 2).toBe(600);
    expect(r.y + r.lado / 2).toBe(400);
  });
});
