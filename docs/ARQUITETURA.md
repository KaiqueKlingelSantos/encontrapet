# Arquitetura do EncontraPet

O EncontraPet é um único Worker da Cloudflare que serve as telas (React com vinext) e a API (`/api/*` e `/auth/*`). Dados ficam no D1 (SQLite), fotos no R2 e a comparação de fotos usa o Workers AI. Não há servidor próprio para manter.

```mermaid
flowchart LR
  Pessoa([Navegador ou celular]) -->|HTTPS| Worker
  subgraph Cloudflare
    Worker[Worker<br/>worker/index.ts]
    Worker -->|páginas| Telas[Telas React<br/>app/ e components/]
    Worker -->|/api e /auth| API[Regras do servidor<br/>lib/server/router.ts]
    API --> D1[(D1<br/>anúncios, contas, denúncias, logs)]
    API --> R2[(R2<br/>fotos)]
    API --> IA[Workers AI<br/>vetor da foto]
    Cron[Rotina diária 03:17] --> Worker
  end
  API -->|login| Google[Google OAuth]
  API -->|avisos| Resend[Resend<br/>e-mails]
  GitHub[GitHub Actions] -->|testes a cada envio| Worker
  GitHub -->|backup semanal| R2
```

## Pastas

| Pasta | Papel |
| --- | --- |
| `worker/` | Entrada do Worker: envia `/api`, `/auth`, `robots.txt` e `sitemap.xml` para a API, o resto para as telas; aplica os cabeçalhos de segurança; roda a rotina diária |
| `app/` | Telas, uma pasta por endereço (`app/animais/[id]` = `/animais/123`); `not-found.tsx` e `error.tsx` tratam 404 e falhas |
| `components/` | Partes reutilizadas pelas telas (câmera, cartões, patrocinadores, chamadas à API) |
| `lib/server/` | Regras de negócio, sem dependência de tela; cada arquivo cuida de um assunto (veja abaixo) |
| `migrations/` | Estrutura do banco, aplicada em ordem por `npm run db:local` e `npm run db:remote` |
| `tests/` | Testes da API e das regras, com banco SQLite em memória e serviços externos simulados |
| `scripts/` | Assistente de lançamento, conferência antes de publicar e testes do site compilado |
| `.github/` | Verificação automática, backup e Dependabot |

## Módulos do servidor (`lib/server/`)

| Arquivo | Responsabilidade |
| --- | --- |
| `router.ts` | Tabela de rotas, conferência de origem (CSRF) e tratamento de erros |
| `context.ts` | Usuário da sessão, administrador, aceite dos termos |
| `auth.ts`, `google.ts`, `session.ts` | Login com Google (PKCE, `state`, `nonce`), cookie assinado, sair de todos os aparelhos |
| `listings.ts` | Publicar, listar, detalhar, encerrar, apagar, contato, pistas, fotos, busca por foto |
| `adoptions.ts` | Fila de análise das adoções |
| `moderation.ts` | Denúncias, protocolo, decisão, contestação (Decreto 8.771/2016, art. 16-E) |
| `sponsors.ts`, `shops.ts` | Patrocinadores e vitrine de lojas |
| `account.ts` | Exportação e exclusão da conta (LGPD) |
| `images.ts` | Valida o JPEG e remove metadados e GPS |
| `similarity.ts` | Vetor da foto (Workers AI) e ordenação por semelhança |
| `ratelimit.ts` | Limites por usuário e por IP |
| `mail.ts` | Envio de avisos pelo Resend |
| `maintenance.ts` | Rotina diária: prazos de guarda, fotos órfãs, vetores faltantes |
| `headers.ts`, `seo.ts` | Cabeçalhos de segurança, `robots.txt` e `sitemap.xml` |
| `validation.ts` | Validação de todas as entradas |

## Busca por foto

1. A foto é reduzida para no máximo 1280 px no aparelho, e o servidor remove os metadados.
2. O modelo `@cf/google/embeddinggemma-2` gera um vetor da imagem, guardado junto com o anúncio.
3. Na busca, o vetor da foto nova é comparado com os 500 anúncios ativos mais recentes da mesma espécie e situação.
4. O site mostra os mais parecidos como sugestões, nunca como confirmação de que é o mesmo animal.

## Banco de dados

Tabelas: `users`, `photos`, `listings`, `sightings`, `reports`, `sponsors`, `products`, `access_logs` e `rate_limits`. Consultas usam parâmetros (`?`), nunca texto montado a partir de entrada do usuário.

## Garantia de qualidade

Cada envio ao GitHub roda, no Node 22 e no 26: lint, tipos, testes, compilação, teste de fumaça do site compilado, abertura das páginas no Chromium e auditoria das dependências.
