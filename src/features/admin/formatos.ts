/** Data e hora curtas do painel, no fuso de quem olha: "07/12/26, 14:30". */
export const dataHora = (iso: string) => new Date(iso).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", year: "2-digit", hour: "2-digit", minute: "2-digit" });
