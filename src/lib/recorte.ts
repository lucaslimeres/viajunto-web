// O recorte quadrado da foto de perfil no site (decisão 45). Só do site: no app, o celular recorta.

/** Até quanto dá para aproximar. */
export const ZOOM_MAXIMO = 3;

export type Posicao = { x: number; y: number };
export type Recorte = { x: number; y: number; lado: number };

/** Escala da foto no quadro: com zoom 1, o lado menor da foto enche o quadro. */
export const escalaNoQuadro = (largura: number, altura: number, quadro: number, zoom: number) => (quadro / Math.min(largura, altura)) * zoom;

/** Mantém a foto cobrindo o quadro inteiro: o canto da foto nunca entra no quadro. */
export function prender(p: Posicao, largura: number, altura: number, quadro: number, escala: number): Posicao {
  const minX = quadro - largura * escala;
  const minY = quadro - altura * escala;
  return { x: Math.min(0, Math.max(minX, p.x)), y: Math.min(0, Math.max(minY, p.y)) };
}

/** A foto no meio do quadro. */
export const centro = (largura: number, altura: number, quadro: number, escala: number): Posicao => ({
  x: (quadro - largura * escala) / 2,
  y: (quadro - altura * escala) / 2,
});

/** Troca o zoom sem tirar do lugar o ponto que está no meio do quadro. */
export function mudarZoom(p: Posicao, largura: number, altura: number, quadro: number, escalaAntes: number, escalaDepois: number): Posicao {
  const meio = quadro / 2;
  const fx = (meio - p.x) / escalaAntes;
  const fy = (meio - p.y) / escalaAntes;
  return prender({ x: meio - fx * escalaDepois, y: meio - fy * escalaDepois }, largura, altura, quadro, escalaDepois);
}

/** O pedaço da foto original (em pixels) que aparece no quadro. */
export function recorteDaFoto(p: Posicao, largura: number, altura: number, quadro: number, escala: number): Recorte {
  const lado = Math.min(quadro / escala, largura, altura);
  const x = Math.max(0, Math.min(largura - lado, -p.x / escala));
  const y = Math.max(0, Math.min(altura - lado, -p.y / escala));
  return { x: Math.round(x), y: Math.round(y), lado: Math.round(lado) };
}
