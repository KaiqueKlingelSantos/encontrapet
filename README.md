# EncontraPet

Plataforma para encontrar animais perdidos em Ourinhos e região, com busca por foto assistida por inteligência artificial.

## Funcionalidades
- foto pela câmera do celular ou galeria, sem metadados de localização;
- busca de animais visualmente parecidos (Cloudflare Workers AI, EmbeddingGemma 2);
- publicação em três etapas e filtros por situação, espécie, porte e texto;
- login com Google; telefone exibido apenas a usuários conectados;
- pistas entregues ao responsável e encerramento do alerta;
- adoção gratuita com aprovação antes da publicação e modelo de termo;
- vitrine de lojas parceiras, com pedido pelo WhatsApp da loja (sem pagamento no site);
- denúncia com protocolo, decisão fundamentada e contestação;
- exportação e exclusão dos dados do usuário;
- patrocínios identificados como publicidade, com contagem de cliques.

## Tecnologias
React 19, TypeScript e Vinext em Cloudflare Workers; D1 (SQL), R2 (fotos) e Workers AI.

## Estrutura
```text
app/          telas
components/   componentes (câmera, resultados, acesso)
lib/server/   API, regras de negócio e segurança
migrations/   esquema do banco
tests/        testes do servidor (npm test)
worker/       ponto de entrada
```

Detalhes e diagrama: [docs/ARQUITETURA.md](docs/ARQUITETURA.md).

## Executar e publicar
Veja [docs/PUBLICAR.md](docs/PUBLICAR.md).

## Autores
Kaique Klingel Santos e Felipe Gabriel — Projeto Integrador, Engenharia de Software, UNIFIO.
