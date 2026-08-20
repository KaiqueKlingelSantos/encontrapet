# EncontraPet

Plataforma web colaborativa para publicação e localização de animais perdidos ou avistados em Ourinhos e região.

O projeto foi desenvolvido para a disciplina de **Projeto Integrador**, do 6º semestre de Engenharia de Software da UNIFIO. A proposta é organizar alertas locais, aproximar pistas relevantes das pessoas responsáveis e aumentar as chances de reencontro.

## Funcionalidades

- consulta de animais desaparecidos e avistados;
- pesquisa por nome, raça, cor, bairro e cidade;
- filtros por situação, espécie e porte;
- página detalhada de cada alerta;
- contato com o responsável pelo WhatsApp;
- envio de informações sobre avistamentos;
- publicação de alertas em três etapas;
- upload e armazenamento de fotografias;
- autenticação para proteger publicações;
- área para acompanhamento dos próprios anúncios;
- atualização do alerta após o reencontro;
- interface responsiva para computador e celular.

## Tecnologias

- **Frontend:** React 19, TypeScript e Vinext;
- **Estilização:** CSS responsivo com identidade visual própria;
- **Backend:** rotas de API executadas em Cloudflare Workers;
- **Banco de dados:** Cloudflare D1 com Drizzle ORM;
- **Imagens:** Cloudflare R2;
- **Autenticação:** Sign in with ChatGPT no ambiente de hospedagem;
- **Hospedagem:** OpenAI Sites.

## Estrutura principal

```text
app/
├── animais/          # busca, filtros e fichas dos animais
├── api/              # alertas, atualização de status e uploads
├── meus-anuncios/    # área da pessoa responsável
├── publicar/         # cadastro de desaparecimento ou avistamento
├── globals.css       # identidade visual e responsividade
└── page.tsx          # página inicial

db/
├── index.ts          # conexão com D1
└── schema.ts         # modelo relacional dos alertas
```

## Executando localmente

### Requisitos

- Node.js 22.13 ou superior;
- npm;
- ambiente compatível com Cloudflare Workers.

### Instalação

```bash
npm ci
npm run dev
```

O servidor de desenvolvimento indicará o endereço local no terminal.

### Outros comandos

```bash
npm run build        # gera a versão de produção
npm run lint         # verifica o código
npm run db:generate  # gera migrações do banco
```

Para utilizar banco, upload e autenticação fora da hospedagem original, será necessário configurar bindings equivalentes a `DB` e `BUCKET` e adaptar o provedor de identidade.

## Dados demonstrativos

Os alertas e contatos exibidos inicialmente são fictícios e servem apenas para demonstrar o fluxo do sistema. As fotografias demonstrativas utilizam imagens do Unsplash.

## Autor

**Kaique Klingel Santos e equipe do Projeto Integrador**  
Engenharia de Software — UNIFIO, Ourinhos/SP
