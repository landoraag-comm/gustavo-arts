# Gustavo Arts — Barber & Store

Site da **Gustavo Arts — Barber & Store** (desde 2012): agendamento online por barbeiro + loja (vitrine, sacola e pedidos) com painel administrativo.

Next.js 15 · TypeScript · Tailwind CSS 4 · Framer Motion · Firebase (Auth + Firestore)

## O que tem

| Página | Para quem | O que faz |
|---|---|---|
| `/` | todos | Carregamento com poste de barbeiro, hero, serviços e preços ("a partir de" quando cada barbeiro cobra diferente), barbeiros com "próximo horário livre", o espaço, contato, WhatsApp flutuante |
| `/agendar` | clientes | Barbeiro → serviço + adicionais (lavagem pós-corte, sobrancelha…) → dia e horário → nome e celular. Mostra só **livre/ocupado** e o preço do barbeiro escolhido. Aceita `?barbeiro=marcos&servico=degrade` |
| `/entrar` | clientes e equipe | Login único; o perfil decide para onde vai |
| `/primeiro-acesso` | dono | Cria a conta do dono, o perfil dele e o catálogo. Funciona **uma vez só** |
| `/conta` | cliente logado | Próximos horários, histórico, cancelar |
| `/painel` | barbeiros | Agenda do dia, lançar cliente (balcão/telefone), aceitar/recusar pedidos, marcar atendido/faltou, bloquear horários, clientes, horários da semana, folgas, perfil com foto e preços |
| `/painel` (dono) | administrador | Tudo acima **mais**: Visão geral (dashboards), Agenda geral (todos lado a lado), Equipe (cadastrar barbeiros com foto e login), Catálogo (serviços e preço de cada barbeiro) |

### Loja

| Página | O que faz |
|---|---|
| `/loja` | Vitrine com filtros por categoria, busca e ordenação; selos de promoção, últimas peças e esgotado |
| `/loja/produto?id=…` | Fotos, tamanhos com estoque, quantidade, "Adicionar à sacola", dúvida no WhatsApp |
| Sacola (menu) | Gaveta lateral com quantidades, barra de entrega grátis e "Finalizar pedido" |
| `/loja/finalizar` | Dados, retirada ou entrega, Pix / cartão / dinheiro. Cria o pedido e oferece enviar no WhatsApp |
| `/conta` | O cliente logado acompanha os pedidos e pode cancelar enquanto estiver "novo" |
| Painel → **Vendas** | Faturamento, ticket, peças, a receber, gráfico por dia e categoria, mais vendidos, pagamento, tamanhos, estoque baixo |
| Painel → **Pedidos da loja** | Novo → Confirmado (baixa o estoque) → Pronto → Concluído; cancelar devolve o estoque; mensagem pronta para o cliente no WhatsApp |
| Painel → **Produtos** | Cadastro com até 5 fotos, preço "de/por", tamanhos e estoque por tamanho, destaque e mostrar/esconder. "Importar 10 exemplos" quando a loja está vazia |

Sem pagamento online: o pedido chega como "novo" e a loja confirma com o cliente. Taxa de entrega, entrega grátis e chave Pix ficam em `src/config/site.ts` → `store`.

### Dashboards do dono

- Atendidos hoje / na semana / no mês, faturamento e quantos ainda estão agendados.
- Filtro de período (hoje, esta semana, 7 dias, este mês, 30 dias, mês passado, 90 dias) e de barbeiro.
- Cortes (ou R$) por dia de cada barbeiro, com tabela; ranking por barbeiro (cortes, faturamento, ticket médio, média por dia, ocupação da agenda, faltas); serviços mais feitos; mapa de horários de maior movimento; tabela de preço de cada serviço com cada barbeiro.
- "Atendido" = marcado como concluído **ou** confirmado cujo horário já passou.

### Regras de agendamento

- Horário padrão de todo barbeiro novo: **segunda a sábado, 8h às 18h, de uma em uma hora**. Cada um muda em *Horários* (pode ser a cada 30, 45 ou 60 min, com intervalo e folgas).
- Serviço que dura mais que um horário ocupa os horários seguintes.
- **Sem login:** só nome e celular → fica **aguardando** até o barbeiro aceitar. O horário já fica reservado.
- **Com login** ou **lançado pelo painel:** confirmado na hora.
- Recusar ou cancelar libera o horário no site imediatamente.
- Dois clientes não conseguem pegar o mesmo horário (garantido pelo banco, não só pela tela).
- O cliente nunca vê quem marcou nem o motivo de um horário estar ocupado.

## Rodar

```bash
npm install
npm run dev
```

Sem a configuração do Firebase o site roda em **modo demonstração** (dados só no navegador). Logins de teste: dono `gustavo@gustavoarts.demo`; barbeiros `lucas@`, `mateus@`, `david@gustavoarts.demo` — senha `gustavo`.

## Ligar o Firebase (tudo pelo Codespace)

1. **Authentication → Método de login →** ative *E-mail/senha*.
2. **Firestore Database →** crie o banco (região `southamerica-east1`).
3. **Configurações do projeto → Seus apps →** app Web → copie a configuração para `src/config/firebase.ts` (pode ficar no repositório: não é segredo; quem protege os dados são as regras).
4. Publique regras, índices e o site:
   ```bash
   npx firebase-tools login --no-localhost
   npm run build
   npx firebase-tools deploy --only firestore,hosting
   ```
5. Abra `https://gustavo-arts.web.app/primeiro-acesso` e crie a conta do dono **logo após o primeiro deploy** (a primeira conta criada ali vira a dona da barbearia).
6. No painel, vá em **Equipe → Novo barbeiro** para cadastrar cada barbeiro (nome, foto, e-mail e senha provisória).

O `npm run seed` (com `service-account.json`) continua funcionando como alternativa, mas não é mais necessário.

### Estrutura do banco

| Coleção | Leitura | Conteúdo |
|---|---|---|
| `config/main` | pública | `ownerUid` — marca que a barbearia já tem dono |
| `services` | pública | nome, preço base, duração, categoria, se é adicional |
| `barbers` | pública | perfil, foto, preços próprios, horários da semana, intervalo entre horários, folgas |
| `busy` | pública | **só** `barberId`, `date`, `time` — id `barbeiro_data_HHmm` |
| `appointments` | barbeiro dono / administrador / cliente dono | nome, celular, serviço + adicionais, valor, status |
| `users` | o próprio usuário / administrador | papel (`client`, `barber`, `admin`, `disabled`) |

Fotos dos barbeiros são reduzidas no navegador (≈ 40 KB) e salvas no próprio cadastro — não precisa do Firebase Storage, que exige plano pago.

## Onde mudar as coisas

- **Endereço, horários, WhatsApp, Instagram:** `src/config/site.ts` — ⚠️ o número do WhatsApp ainda é provisório.
- **Serviços, preços e horário padrão:** pelo painel (Catálogo / Horários). Os valores iniciais ficam em `src/lib/seed.ts`.
- **Fotos do espaço:** coloque em `public/fotos/` e preencha `src/config/gallery.ts`.
- **Foto de cada barbeiro:** o dono envia em *Painel → Equipe*, ou o próprio barbeiro em *Painel → Perfil*.
- **Logo oficial:** salve em `public/brand/` e troque o componente `Monogram` em `src/components/brand.tsx`. O atual é uma versão vetorial provisória.
- **Cores e fontes:** `src/app/globals.css` (bloco `@theme`).

## Publicar

Firebase Hosting (`npm run build` gera a pasta `out/`; `npx firebase-tools deploy --only hosting`).
