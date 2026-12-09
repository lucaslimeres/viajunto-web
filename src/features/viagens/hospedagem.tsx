import { Plus, Wifi, X } from "lucide-react";
import type { ReactNode } from "react";
import { useFieldArray, type UseFormReturn } from "react-hook-form";
import { Avatar, Campo } from "@/components/ui/app";
import { Button } from "@/components/ui/button";
import { useCopiar } from "@/features/viagens/copiar";
import { diaEHora } from "@/lib/datas";
import type { FormHospedagem } from "@/lib/esquemas";
import { linkWhatsApp } from "@/lib/links";
import type { Horario, InfoHospedagem } from "@/lib/tipos";

/**
 * As informações opcionais de cada acomodação (decisão 29): check-in, check-out, Wi-Fi, regras da
 * casa, outros cartões e contatos. Eram as "Informações" da viagem. Igual ao app.
 */

const rotulo = "text-[13px] font-bold tracking-wide text-texto-3 uppercase";

function cartaoHorario(titulo: string, h: Horario) {
  const valor = diaEHora(h.data, h.hora);
  if (!valor && !h.nota) return null;
  return { titulo, valor: valor ?? "Combinar", detalhe: h.nota };
}

/** O que a galera vê no cartão da acomodação. Não mostra nada se estiver tudo vazio. */
export function InfoDaHospedagem({ i }: { i: InfoHospedagem }) {
  const { copiado, copiar } = useCopiar();
  const cartoes = [
    cartaoHorario("Check-in", i.checkIn),
    cartaoHorario("Check-out", i.checkOut),
    ...i.destaques,
  ].filter((c) => !!c);
  return (
    <>
      {cartoes.length ? (
        <div className="grid grid-cols-2 gap-3">
          {cartoes.map((c, n) => (
            <div
              key={n}
              className="flex flex-col gap-1 rounded-2xl bg-areia p-4"
            >
              <p className={rotulo}>{c.titulo}</p>
              <p className="text-lg font-bold">{c.valor}</p>
              {c.detalhe ? (
                <p className="text-sm text-texto-3">{c.detalhe}</p>
              ) : null}
            </div>
          ))}
        </div>
      ) : null}

      {i.wifi.rede || i.wifi.senha ? (
        <div className="flex items-center gap-4 rounded-2xl bg-areia p-4">
          <Wifi aria-hidden className="size-6 shrink-0" />
          <div className="min-w-0 flex-1">
            <p className={rotulo}>
              {i.wifi.rede ? `Wi-Fi · ${i.wifi.rede}` : "Wi-Fi"}
            </p>
            {i.wifi.senha ? (
              <p className="min-w-0 [overflow-wrap:anywhere] text-lg font-bold">
                Senha: {i.wifi.senha}
              </p>
            ) : (
              <p className="text-texto-3">Sem senha</p>
            )}
          </div>
          {i.wifi.senha ? (
            <Button
              variant="contorno"
              tamanho="pequeno"
              onClick={() => void copiar("wifi", i.wifi.senha!)}
            >
              {copiado === "wifi" ? "Copiada!" : "Copiar"}
            </Button>
          ) : null}
        </div>
      ) : null}

      {i.regras.length ? (
        <div>
          <h3 className={`${rotulo} mb-3 text-sm`}>Regras da casa</h3>
          <ul className="flex flex-wrap gap-2">
            {i.regras.map((r) => (
              <li
                key={r}
                className="rounded-full bg-sol-claro px-4 py-2 font-semibold"
              >
                {r}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {i.contatos.map((c, n) => {
        const whats = c.telefone ? linkWhatsApp(c.telefone) : null;
        return (
          <div
            key={n}
            className="flex items-center gap-4 rounded-2xl bg-areia p-4"
          >
            <Avatar nome={c.nome} tamanho={44} />
            <div className="min-w-0 flex-1">
              <p className="font-bold">{c.nome}</p>
              {c.descricao ? (
                <p className="text-sm text-texto-3">{c.descricao}</p>
              ) : null}
              {c.telefone && !whats ? (
                <p className="text-sm text-texto-3">{c.telefone}</p>
              ) : null}
            </div>
            {whats ? (
              <Button asChild variant="grafite" tamanho="pequeno">
                <a href={whats} target="_blank" rel="noreferrer">
                  WhatsApp
                </a>
              </Button>
            ) : null}
          </div>
        );
      })}
    </>
  );
}

/** Os campos no formulário da acomodação. */
export function CamposDaHospedagem({
  form,
  ida,
}: {
  form: UseFormReturn<FormHospedagem>;
  ida: string;
}) {
  const regras = useFieldArray({ control: form.control, name: "regras" });
  const destaques = useFieldArray({ control: form.control, name: "destaques" });
  const contatos = useFieldArray({ control: form.control, name: "contatos" });
  const e = form.formState.errors;
  const r = form.register;
  return (
    <div className="flex flex-col gap-10">
      <div>
        <h2 className="text-2xl font-bold">O que a galera precisa saber</h2>
        <p className="text-texto-2">
          Tudo é opcional. Todo mundo da viagem vê, inclusive a senha do Wi-Fi.
        </p>
      </div>
      {(["checkIn", "checkOut"] as const).map((q) => (
        <Secao key={q} titulo={q === "checkIn" ? "Check-in" : "Check-out"}>
          <div className="grid gap-5 sm:grid-cols-2">
            <Campo rotulo="Dia" type="date" min={ida} {...r(`${q}Data`)} />
            <Campo
              rotulo="Hora"
              type="time"
              erro={e[`${q}Hora`]?.message}
              {...r(`${q}Hora`)}
            />
          </div>
          <Campo
            rotulo="Observação"
            placeholder={
              q === "checkIn"
                ? "Chave com o caseiro"
                : "Deixar a chave na caixa"
            }
            maxLength={80}
            erro={e[`${q}Nota`]?.message}
            {...r(`${q}Nota`)}
          />
        </Secao>
      ))}

      <Secao titulo="Wi-Fi">
        <div className="grid gap-5 sm:grid-cols-2">
          <Campo
            rotulo="Nome da rede"
            maxLength={60}
            erro={e.wifiRede?.message}
            {...r("wifiRede")}
          />
          <Campo
            rotulo="Senha"
            maxLength={60}
            erro={e.wifiSenha?.message}
            {...r("wifiSenha")}
          />
        </div>
      </Secao>

      <Secao
        titulo="Regras da casa"
        adicionar={
          regras.fields.length < 20
            ? {
                rotulo: "Adicionar regra",
                aoClicar: () => regras.append({ texto: "" }),
              }
            : undefined
        }
      >
        {regras.fields.map((f, n) => (
          <Linha
            key={f.id}
            rotulo={`Tirar regra ${n + 1}`}
            aoTirar={() => regras.remove(n)}
          >
            <Campo
              rotulo={`Regra ${n + 1}`}
              placeholder="Som baixo depois das 2h"
              maxLength={60}
              erro={e.regras?.[n]?.texto?.message}
              {...r(`regras.${n}.texto`)}
            />
          </Linha>
        ))}
      </Secao>

      <Secao
        titulo="Outros cartões"
        ajuda="Para o que não tem campo: balsa, quartos, vaga na garagem…"
        adicionar={
          destaques.fields.length < 8
            ? {
                rotulo: "Adicionar cartão",
                aoClicar: () =>
                  destaques.append({ titulo: "", valor: "", detalhe: "" }),
              }
            : undefined
        }
      >
        {destaques.fields.map((f, n) => (
          <Linha
            key={f.id}
            rotulo={`Tirar cartão ${n + 1}`}
            aoTirar={() => destaques.remove(n)}
          >
            <Campo
              rotulo="Título"
              placeholder="Quartos"
              maxLength={30}
              erro={e.destaques?.[n]?.titulo?.message}
              {...r(`destaques.${n}.titulo`)}
            />
            <Campo
              rotulo="Texto"
              placeholder="3 suítes"
              maxLength={40}
              erro={e.destaques?.[n]?.valor?.message}
              {...r(`destaques.${n}.valor`)}
            />
            <Campo
              rotulo="Detalhe"
              placeholder="Casal na suíte da frente"
              maxLength={60}
              erro={e.destaques?.[n]?.detalhe?.message}
              {...r(`destaques.${n}.detalhe`)}
            />
          </Linha>
        ))}
      </Secao>

      <Secao
        titulo="Contatos"
        ajuda="Caseiro, anfitrião, recepção. Com telefone, aparece o botão do WhatsApp."
        adicionar={
          contatos.fields.length < 5
            ? {
                rotulo: "Adicionar contato",
                aoClicar: () =>
                  contatos.append({ nome: "", descricao: "", telefone: "" }),
              }
            : undefined
        }
      >
        {contatos.fields.map((f, n) => (
          <Linha
            key={f.id}
            rotulo={`Tirar contato ${n + 1}`}
            aoTirar={() => contatos.remove(n)}
          >
            <Campo
              rotulo="Nome"
              placeholder="Marcos, caseiro"
              maxLength={40}
              erro={e.contatos?.[n]?.nome?.message}
              {...r(`contatos.${n}.nome`)}
            />
            <Campo
              rotulo="Para quê"
              placeholder="Dúvidas sobre a casa"
              maxLength={80}
              erro={e.contatos?.[n]?.descricao?.message}
              {...r(`contatos.${n}.descricao`)}
            />
            <Campo
              rotulo="Telefone"
              type="tel"
              placeholder="(12) 99999-0000"
              maxLength={20}
              erro={e.contatos?.[n]?.telefone?.message}
              {...r(`contatos.${n}.telefone`)}
            />
          </Linha>
        ))}
      </Secao>
    </div>
  );
}

function Secao({
  titulo,
  ajuda,
  adicionar,
  children,
}: {
  titulo: string;
  ajuda?: string;
  adicionar?: { rotulo: string; aoClicar: () => void };
  children: ReactNode;
}) {
  return (
    <fieldset className="flex flex-col gap-4">
      <legend className="mb-1 text-xl font-bold">{titulo}</legend>
      {ajuda ? <p className="-mt-2 text-sm text-texto-3">{ajuda}</p> : null}
      {children}
      {adicionar ? (
        <Button
          type="button"
          variant="contorno"
          tamanho="pequeno"
          className="self-start"
          onClick={adicionar.aoClicar}
        >
          <Plus aria-hidden /> {adicionar.rotulo}
        </Button>
      ) : null}
    </fieldset>
  );
}

function Linha({
  rotulo,
  aoTirar,
  children,
}: {
  rotulo: string;
  aoTirar: () => void;
  children: ReactNode;
}) {
  return (
    <div className="flex items-start gap-2 rounded-3xl border border-borda bg-white p-4">
      <div className="flex flex-1 flex-col gap-4">{children}</div>
      <button
        type="button"
        aria-label={rotulo}
        onClick={aoTirar}
        className="inline-flex size-11 items-center justify-center rounded-full text-texto-3 hover:bg-areia"
      >
        <X aria-hidden className="size-5" />
      </button>
    </div>
  );
}
