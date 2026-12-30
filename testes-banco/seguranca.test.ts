import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { beforeAll, describe, expect, it } from "vitest";
import type { Database } from "../servidor/banco";

// Ataques contra o Supabase local, com o que qualquer visitante tem: a chave pública.
const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const chave = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";
if (!/^http:\/\/(127\.0\.0\.1|localhost)[:/]/.test(url)) {
  throw new Error("Estes testes gravam dados: rode só no Supabase local.");
}

type Cliente = SupabaseClient<Database>;
const novoCliente = (): Cliente => createClient<Database>(url, chave, { auth: { persistSession: false } });

async function entrar(fim: number): Promise<Cliente> {
  const c = novoCliente();
  const phone = `+552390000000${fim}`;
  const envio = await c.auth.signInWithOtp({ phone });
  if (envio.error) throw envio.error;
  const { error } = await c.auth.verifyOtp({ phone, token: "123456", type: "sms" });
  if (error) throw error;
  return c;
}

const TABELAS = ["perfis", "eventos", "convidados", "itens", "lancamentos", "mensagens"] as const;
const COLUNAS = { eventos: "id, nome, chave_pix", convidados: "id, nome" } as Record<string, string>;
const ler = (c: Cliente, tabela: (typeof TABELAS)[number]) => c.from(tabela).select(COLUNAS[tabela] ?? "*");
const criar = async (c: Cliente, nome = "Churrasco") => {
  const { data, error } = await c.rpc("criar_evento", {
    p_nome: nome,
    p_quando: "",
    p_onde: "",
    p_valor: 5000,
    p_modo: "ambos",
    p_tipo_chave: "email",
    p_chave_pix: "rafa@exemplo.com",
    p_convidados: ["Ana", "Léo"],
    p_itens: [{ nome: "Carvão", quem: "Ana" }, { nome: "Gelo", quem: null }, { nome: "Sal", quem: "" }],
  });
  if (error) throw error;
  const e = await c.from("eventos").select("id").eq("codigo", data).single();
  return { codigo: data, id: e.data!.id };
};
const nulo = null as unknown as string;
const compra = (c: Cliente, evento: string, valor = 12000, item: string | null = null) =>
  c.rpc("anotar", {
    p_evento: evento, p_texto: "comprei", p_tipo: "compra", p_descricao: "Carne", p_valor: valor, p_item: item as string,
  });

let rafa: Cliente, ana: Cliente, intruso: Cliente;
let evento: { codigo: string; id: string };
let idAna: string;

beforeAll(async () => {
  [rafa, ana, intruso] = await Promise.all([entrar(1), entrar(2), entrar(3)]);
  await rafa.rpc("salvar_nome", { p_nome: "Rafa" });
  await intruso.rpc("salvar_nome", { p_nome: "Zé" });
  evento = await criar(rafa);
  const convite = await ana.rpc("ver_convite", { p_codigo: evento.codigo });
  const { livres } = convite.data as { livres: { id: string; nome: string }[] };
  idAna = livres.find((l) => l.nome === "Ana")!.id;
  const { error } = await ana.rpc("entrar_no_evento", { p_codigo: evento.codigo, p_convidado: idAna, p_nome: nulo });
  if (error) throw error;
});

describe("sem código confirmado", () => {
  it("visitante não lê nada nem chama função", async () => {
    const c = novoCliente();
    for (const t of TABELAS) expect((await ler(c, t)).error, t).not.toBeNull();
    expect((await c.rpc("ver_convite", { p_codigo: evento.codigo })).error).not.toBeNull();
    expect((await c.rpc("meus_convites")).error).not.toBeNull();
  });

  it("não cria conta por e-mail nem anônima", async () => {
    const c = novoCliente();
    expect((await c.auth.signUp({ email: "x@exemplo.com", password: "Senha-forte-123" })).error).not.toBeNull();
    expect((await c.auth.signInAnonymously()).error).not.toBeNull();
  });

  it("cadastro por senha com o celular de outra pessoa não dá acesso, nem depois que ela entra", async () => {
    const golpista = novoCliente();
    const phone = "+5523900000004";
    const cadastro = await golpista.auth.signUp({ phone, password: "Senha-do-golpista-1" });
    expect(cadastro.data.session).toBeNull();
    await new Promise((ok) => setTimeout(ok, 1200)); // intervalo mínimo entre códigos
    const vitima = await entrar(4);
    await vitima.rpc("salvar_nome", { p_nome: "Vítima" });
    await criar(vitima);
    await golpista.auth.signInWithPassword({ phone, password: "Senha-do-golpista-1" });
    expect((await ler(golpista, "eventos")).data ?? []).toEqual([]);
    expect((await ler(golpista, "perfis")).data ?? []).toEqual([]);
    expect((await golpista.rpc("salvar_nome", { p_nome: "Golpe" })).error).not.toBeNull();
  });

  it("senha definida depois também não abre os dados", async () => {
    const senha = "Outra-senha-forte-1";
    await intruso.auth.updateUser({ password: senha });
    const c = novoCliente();
    await c.auth.signInWithPassword({ phone: "+5523900000003", password: senha });
    expect((await ler(c, "perfis")).data ?? []).toEqual([]);
  });

  it("código errado não entra", async () => {
    const c = novoCliente();
    await c.auth.signInWithOtp({ phone: "+5523900000004" });
    const r = await c.auth.verifyOtp({ phone: "+5523900000004", token: "000000", type: "sms" });
    expect(r.error).not.toBeNull();
  });
});

describe("quem entrou, mas não participa", () => {
  it("não lê nada do evento", async () => {
    for (const t of TABELAS) {
      const { data } = await ler(intruso, t);
      expect(JSON.stringify(data), t).not.toMatch(/Churrasco|rafa@|Ana|Carvão/);
    }
    expect((await intruso.from("eventos").select("id").eq("id", evento.id)).data).toEqual([]);
  });

  it("não executa nenhuma função no evento", async () => {
    const e = { p_evento: evento.id };
    const pedidos = [
      compra(intruso, evento.id),
      intruso.rpc("acertar", { ...e, p_convidado: idAna, p_tipo: "pix", p_valor: 1 }),
      intruso.rpc("apagar_lancamento", { ...e, p_lancamento: evento.id }),
      intruso.rpc("marcar_item", { ...e, p_item: evento.id, p_feito: true }),
      intruso.rpc("atribuir_item", { ...e, p_item: evento.id, p_convidado: idAna }),
      intruso.rpc("adicionar_item", { ...e, p_nome: "x" }),
      intruso.rpc("apagar_item", { ...e, p_item: evento.id }),
      intruso.rpc("adicionar_convidado", { ...e, p_nome: "x" }),
      intruso.rpc("isentar_convidado", { ...e, p_convidado: idAna, p_isento: true }),
      intruso.rpc("tirar_convidado", { ...e, p_convidado: idAna }),
      intruso.rpc("trocar_link", e),
      intruso.rpc("apagar_evento", e),
    ];
    for (const r of await Promise.all(pedidos)) expect(r.error?.code).toBe("RA001");
  });

  it("o convite mostra só o nome do evento e os nomes livres", async () => {
    const { data } = await intruso.rpc("ver_convite", { p_codigo: evento.codigo });
    expect(Object.keys(data as object).sort()).toEqual(["livres", "nome"]);
    expect(JSON.stringify(data)).not.toMatch(/rafa@|Ana/);
    expect((await intruso.rpc("ver_convite", { p_codigo: "0".repeat(32) })).data).toBeNull();
  });

  it("não toma o lugar de quem já entrou", async () => {
    const r = await intruso.rpc("entrar_no_evento", { p_codigo: evento.codigo, p_convidado: idAna, p_nome: nulo });
    expect(r.error?.message).toMatch(/Alguém já entrou/);
  });
});

describe("participante que não organiza", () => {
  it("não grava direto nas tabelas nem lê ids de usuário", async () => {
    expect((await ana.from("eventos").update({ chave_pix: "golpe@exemplo.com" }).eq("id", evento.id)).error).not.toBeNull();
    expect((await ana.from("lancamentos").insert({ evento_id: evento.id, tipo: "pix", convidado_id: idAna, descricao: "x", valor: 1 })).error).not.toBeNull();
    expect((await ana.from("mensagens").delete().eq("evento_id", evento.id)).error).not.toBeNull();
    expect((await ana.from("convidados").select("usuario_id")).error).not.toBeNull();
    expect((await ana.from("eventos").select("organizador_id")).error).not.toBeNull();
  });

  it("não troca a chave Pix nem administra", async () => {
    const r = await ana.rpc("editar_evento", {
      p_evento: evento.id, p_nome: "x", p_quando: "", p_onde: "", p_valor: 1, p_modo: "pix",
      p_tipo_chave: "email", p_chave_pix: "golpe@exemplo.com",
    });
    expect(r.error?.message).toMatch(/Só quem organiza/);
    expect((await ana.rpc("apagar_evento", { p_evento: evento.id })).error).not.toBeNull();
  });

  it("não registra Pix por outra pessoa nem devolução, nem valor inválido", async () => {
    const { data } = await ana.from("convidados").select("id").eq("nome", "Rafa").single();
    const base = { p_evento: evento.id, p_valor: 100 };
    expect((await ana.rpc("acertar", { ...base, p_convidado: data!.id, p_tipo: "pix" })).error).not.toBeNull();
    expect((await ana.rpc("acertar", { ...base, p_convidado: idAna, p_tipo: "devolucao" })).error).not.toBeNull();
    for (const v of [0, -500, 100_000_000]) expect((await compra(ana, evento.id, v)).error).not.toBeNull();
  });

  it("não apaga o gasto de outra pessoa", async () => {
    await compra(rafa, evento.id, 7700);
    const g = await ana.from("lancamentos").select("id").eq("valor", 7700).single();
    const r = await ana.rpc("apagar_lancamento", { p_evento: evento.id, p_lancamento: g.data!.id });
    expect(r.error?.message).toMatch(/Só quem organiza/);
  });
});

describe("uso normal", () => {
  it("anota, marca o item e desfaz por completo", async () => {
    const item = async () => (await ana.from("itens").select("id, feito, convidado_id").eq("evento_id", evento.id).eq("nome", "Gelo").single()).data!;
    const antes = await item();
    expect((await compra(ana, evento.id, 2000, antes.id)).error).toBeNull();
    expect(await item()).toMatchObject({ feito: true, convidado_id: idAna });
    const g = await ana.from("lancamentos").select("id").eq("item_id", antes.id).single();
    expect((await ana.rpc("apagar_lancamento", { p_evento: evento.id, p_lancamento: g.data!.id })).error).toBeNull();
    expect(await item()).toEqual(antes);
    const m = await ana.from("mensagens").select("desfeita, lancamento_id").eq("rotulo", "Carne (Ana)").eq("valor", 2000);
    expect(m.data).toEqual([{ desfeita: true, lancamento_id: null }]);
  });

  it("não mistura eventos: item de outro evento é ignorado", async () => {
    const outro = await criar(rafa, "Outro");
    const { data } = await rafa.from("itens").select("id").eq("evento_id", outro.id).eq("nome", "Gelo").single();
    await rafa.rpc("marcar_item", { p_evento: evento.id, p_item: data!.id, p_feito: true });
    await compra(rafa, evento.id, 100, data!.id);
    const depois = await rafa.from("itens").select("feito").eq("id", data!.id).single();
    expect(depois.data?.feito).toBe(false);
  });

  it("avisa o grupo quando a chave Pix muda", async () => {
    await rafa.rpc("editar_evento", {
      p_evento: evento.id, p_nome: "Churrasco", p_quando: "", p_onde: "", p_valor: 5000, p_modo: "ambos",
      p_tipo_chave: "email", p_chave_pix: "nova@exemplo.com",
    });
    const m = await ana.from("mensagens").select("texto").eq("evento_id", evento.id).like("texto", "A chave Pix%");
    expect(m.data).toHaveLength(1);
  });

  it("trocar o link invalida o antigo", async () => {
    const { data: novo } = await rafa.rpc("trocar_link", { p_evento: evento.id });
    expect(novo).toMatch(/^[0-9a-f]{32}$/);
    expect((await intruso.rpc("ver_convite", { p_codigo: evento.codigo })).data).toBeNull();
    evento.codigo = novo!;
  });

  it("quem é tirado perde o acesso, e apagar o evento apaga tudo", async () => {
    const e = await criar(rafa, "Curto");
    await intruso.rpc("entrar_no_evento", { p_codigo: e.codigo, p_convidado: nulo, p_nome: "rafa" });
    const dele = await intruso.from("convidados").select("id, nome").eq("evento_id", e.id);
    const zé = dele.data!.find((c) => c.nome === "rafa 2")!;
    expect((await rafa.rpc("tirar_convidado", { p_evento: e.id, p_convidado: zé.id })).error).toBeNull();
    expect((await intruso.from("eventos").select("id").eq("id", e.id)).data).toEqual([]);
    await compra(rafa, e.id);
    expect((await rafa.rpc("apagar_evento", { p_evento: e.id })).error).toBeNull();
    expect((await rafa.from("mensagens").select("id").eq("evento_id", e.id)).data).toEqual([]);
  });
});

describe("tempo real", () => {
  const ouvir = async (c: Cliente, topico: string) => {
    await c.realtime.setAuth();
    const recebidos: unknown[] = [];
    const canal = c.channel(topico, { config: { private: true } });
    canal.on("broadcast", { event: "mudou" }, (m) => recebidos.push(m.payload));
    const estado = await new Promise<string>((ok) => canal.subscribe((s) => ok(s)));
    return { estado, recebidos, canal };
  };

  it("só participante ouve, e o aviso não traz dados", { timeout: 30000 }, async () => {
    // Logo depois de zerar o banco, o serviço de tempo real leva alguns segundos para voltar.
    let dela = await ouvir(ana, `evento:${evento.id}`);
    for (let i = 0; i < 10 && dela.estado !== "SUBSCRIBED"; i++) {
      await ana.removeAllChannels();
      await new Promise((ok) => setTimeout(ok, 1000));
      dela = await ouvir(ana, `evento:${evento.id}`);
    }
    const dele = await ouvir(intruso, `evento:${evento.id}`);
    expect(dela.estado).toBe("SUBSCRIBED");
    expect(dele.estado).not.toBe("SUBSCRIBED");
    await compra(rafa, evento.id, 100);
    await expect.poll(() => dela.recebidos.length, { timeout: 8000 }).toBeGreaterThan(0);
    expect(JSON.stringify(dela.recebidos)).not.toMatch(/Carne|Rafa|100/);
    expect(dele.recebidos).toEqual([]);
    await Promise.all([ana.removeAllChannels(), intruso.removeAllChannels()]);
  });
});

it("limita quem fica tentando adivinhar links e quem manda mensagens demais", async () => {
  const msgs = await Promise.all(Array.from({ length: 25 }, () => compra(ana, evento.id, 100)));
  expect(msgs.some((r) => /Muitas mensagens/.test(r.error?.message ?? ""))).toBe(true);
  const links = await Promise.all(Array.from({ length: 65 }, () => intruso.rpc("ver_convite", { p_codigo: "f".repeat(32) })));
  expect(links.some((r) => /Muitas tentativas/.test(r.error?.message ?? ""))).toBe(true);
});
