import type { InfoViagem, TipoRoteiro } from "@/lib/tipos";
import { diaEHora } from "@/lib/datas";

/** Cor do ponto de cada tipo de programa na linha do tempo (igual ao app). */
export const COR_TIPO: Record<TipoRoteiro, string> = {
  passeio: "bg-coral",
  festa: "bg-sol",
  refeicao: "bg-coral-claro",
  deslocamento: "bg-piscina",
  casa: "bg-lavanda",
  outro: "bg-borda-forte",
};

export function estaVazia(i: InfoViagem) {
  return (
    !i.endereco &&
    !i.enderecoDetalhe &&
    !diaEHora(i.checkIn.data, i.checkIn.hora) &&
    !i.checkIn.nota &&
    !diaEHora(i.checkOut.data, i.checkOut.hora) &&
    !i.checkOut.nota &&
    !i.wifi.rede &&
    !i.wifi.senha &&
    !i.regras.length &&
    !i.destaques.length &&
    !i.contatos.length
  );
}
