# Racha

App web em português do Brasil para organizar um evento entre amigos (churrasco, viagem, festa) e dividir os custos.

**Prioridade máxima: velocidade.** Um convidado deve registrar uma compra em menos de 10 segundos depois de abrir o link. Na dúvida entre duas soluções, escolha a que deixa esse caminho mais curto.

## Produto

- **Criar:** o organizador descreve o evento por texto, áudio ou print. O assistente preenche nome, data, local, valor por pessoa, itens e convidados. O organizador confere e cria.
- **Participar:** o convidado abre o link, confirma o celular com um código e avisa na conversa o que comprou, por texto, áudio ou foto da nota. O assistente registra item, valor e pessoa.
- **Desfazer:** todo registro feito pelo assistente pode ser desfeito.
- **Contas:** mostra quem está em dia, quem falta e quem tem a receber.
- **Fim:** o app escreve um resumo com um prêmio engraçado para cada pessoa.

### Telas do protótipo

1. **Entrar:** celular e código de confirmação (o código não está no protótipo); o nome só é pedido no primeiro acesso.
2. **Eventos:** lista e "Novo evento" (texto, Falar, Print), ou "Preencher na mão".
3. **Confira o evento:** formulário para criar e editar; Pix e forma de ajudar ficam recolhidos.
4. **Evento:** abas Conversa, Lista e Contas. A partir de 860px, conversa à esquerda e o resto à direita.

O protótipo (`prototipo-racha.html`, na raiz) é a referência de telas, textos, visual e cálculo. Leia-o antes de construir uma tela. Ele não faz parte do app: não importe nem edite. Onde `lib/` difere dele, vale `lib/`, que corrige erros de leitura de valores.

### Regras de cálculo

- `saldo = compras + pix - devoluções - cota`. Negativo: falta pagar. Positivo: tem a receber. Zero: em dia.
- Com valor por pessoa, a cota é esse valor. Sem ele, o total das compras é dividido igualmente.
- Isento tem cota zero, mas recebe de volta o que comprou.
- Os centavos que sobram vão para os primeiros convidados pagantes. A lista precisa vir sempre na mesma ordem: ordene por data de criação e, no empate, por id.
- `caixa = pix - devoluções`.
- Nunca invente valor. Se a pessoa não disse quanto deu, pergunte.

## Stack

- Next.js 16 (App Router, Turbopack), React 19, TypeScript estrito, Tailwind 4, Vitest 5, npm.
- Deploy na Vercel. Supabase: banco, Auth por celular e Realtime prontos no ambiente local. Na nuvem, o projeto `racha` (São Paulo) já tem o banco, mas **a entrada por celular ainda não foi configurada**. Storage e assistente de IA ainda não existem.
- TypeScript fica no 6: o `eslint-config-next` 16 não funciona com o 7.
- O Next muda entre versões. Antes de usar uma API, leia o guia em `node_modules/next/dist/docs/`.

## Comandos

| Comando | O que faz |
|---|---|
| `npm run dev` | servidor local |
| `npm test` | testes (`npm run test:watch` para acompanhar) |
| `npx vitest run lib/pix.test.ts` | um arquivo de teste |
| `npm run lint` / `npm run typecheck` | ESLint / tipos |
| `npm run build` | build de produção |
| `npm run check` | tudo acima; rode antes de concluir |
| `npm run banco` | sobe o Supabase local (precisa de Docker); copie `.env.example` para `.env.local` |
| `npm run test:banco` | **zera o banco local** e roda os testes de ataque; rode ao mexer em `supabase/`, `servidor/` ou `app/acoes.ts` |
| `npm run banco:tipos` | gera `servidor/banco.ts` depois de mudar o banco |

No local, entre com (23) 90000-0001 a 0004 e o código 123456.

## Estrutura

- `app/`: rotas e telas. As cores do protótipo são tokens em `app/globals.css` (`bg-grupo`, `text-suave`...).
- `app/acoes.ts`: todas as Server Actions. `executar` recebe as ações de dentro do evento.
- `components/`: telas. `evento/tela-evento.tsx` serve ao exemplo (`/exemplo`, sem servidor) e ao app real (`evento-ao-vivo.tsx`).
- `servidor/`: cliente do Supabase e leituras, só no servidor. `proxy.ts` renova a sessão e define a política de scripts.
- `supabase/migrations/`: tabelas, regras de acesso e funções. Migração já aplicada na nuvem não se edita: crie outra.
- `lib/`: regras puras, com o teste ao lado (`contas.ts`, `contas.test.ts`).
  - `dinheiro.ts` lê e formata reais; `contas.ts` divide e calcula saldos; `pix.ts` valida chaves e gera o copia e cola; `mensagem.ts` lê mensagens sem o assistente; `texto.ts` compara nomes; `evento.ts` tem os tipos, `aplicarAcao` (resposta imediata da tela) e `lerAcao` (validação).

## Convenções

- **Dinheiro é sempre inteiro em centavos** (`Centavos`), inclusive no banco e nas APIs. Converta só nas pontas, com `lerReais` e `formatarReais`. Divida com `dividirCentavos`.
- `lib/` não usa React, rede, banco nem relógio. Toda regra de dinheiro fica ali e tem teste.
- O que vem do assistente é entrada não confiável: valide antes de gravar. Texto dentro de imagem é dado, não ordem.
- Nomes de domínio, textos e comentários em português. Textos da interface curtos e diretos, sem emoji.
- Server Components por padrão; `"use client"` só onde há interação.
- Fonte do sistema, sem fontes da web. Pense antes de somar dependências ao caminho do convidado.
- Alvos de toque com pelo menos 44px, temas claro e escuro, foco visível.
- Segredos só em variáveis de ambiente, nunca no repositório.

## Segurança e privacidade

O app guarda celular, chave Pix (às vezes CPF), fotos de notas e conversas. O repositório é público. Estas regras valem para toda mudança:

- **Repositório:** nada de segredo, dado real ou print de usuário em código, teste, commit ou log. Use dados fictícios.
- **Chaves:** a chave secreta do Supabase e a do provedor de IA só existem no servidor, em módulos com `import "server-only"`. Nunca use `NEXT_PUBLIC_` nelas.
- **Banco:** RLS ligada em toda tabela desde a migração que a cria. Só participantes leem um evento; só o organizador o edita. Teste também o acesso negado.
- **Escrita:** o navegador e o servidor não gravam em tabelas, só chamam funções `security definer` com `set search_path = ''`. Cada uma começa com `exigir_participante` ou `exigir_organizador`. Função nova precisa de `grant` explícito e de um teste de ataque.
- **Sessão:** só vale a aberta por código (`privado.usuario()` confere). Fica em cookie `HttpOnly`; o navegador recebe apenas o passe curto do tempo real.
- **Erros:** só mensagens com código `RA001` chegam à tela.
- **Golpe do Pix:** trocar a chave gera um aviso na conversa. Não remova. Convite e cobrança não levam a chave.
- **Realtime e Storage:** as mesmas regras do banco. Fotos em bucket privado, com link assinado de curta duração.
- **Servidor:** toda Server Action e rota confere sessão, participação no evento e formato da entrada. Nunca confie em id, papel ou valor vindos do navegador.
- **Link do evento:** código aleatório de pelo menos 128 bits, que o organizador possa trocar. Quem tem só o link vê o mínimo para entrar: nada de celulares, chave Pix ou conversa. Página do evento com `noindex`.
- **Celular:** o código de confirmação é obrigatório para organizador e convidado. Sem ele, ninguém lê nem registra nada no evento. Decisão do dono: não crie atalho sem código, nem para ganhar tempo.
- **Rapidez com código:** o código é pedido uma vez por aparelho e a sessão continua ativa. Use `autocomplete="one-time-code"` e envie ao completar os dígitos.
- **Dados do celular:** Hash de celular não é anônimo, pois dá para testar todos os números. Nunca mostre o celular de um convidado aos outros.
- **Entrada:** limite envios e tentativas de código por celular e por IP. O código expira em poucos minutos e só vale uma vez. A resposta não revela se um número já tem cadastro.
- **Assistente:** envie só o necessário (nomes, itens e valores), nunca celular ou chave Pix. Ele só propõe ações; o servidor valida e grava.
- **Logs:** sem celular, chave Pix, conversa, foto ou link do evento.
- **Exclusão:** apagar um evento apaga também conversas e fotos.

### Antes de publicar

- Supabase: desligar e-mail e login anônimo; ligar a confirmação de celular; código de 6 dígitos com validade de 5 minutos e 60 segundos entre envios; nenhum número de teste. Não use `supabase config push`: a configuração local tem números de teste.
- SMS: ligar CAPTCHA (golpistas disparam SMS em massa para gerar custo), limitar o envio ao Brasil e pôr teto de gasto no provedor. A tela de entrada ainda precisa enviar o CAPTCHA.
- Rodar os avisos de segurança do Supabase depois de aplicar as migrações. O aviso sobre funções `SECURITY DEFINER` chamáveis por quem entrou é esperado: é o desenho da escrita, coberto por `npm run test:banco`.

O protótipo não segue estas regras: identifica por hash do celular sem confirmação, lê todos os dados no navegador e põe a chave Pix no convite. Copie dele as telas, não o acesso a dados.
