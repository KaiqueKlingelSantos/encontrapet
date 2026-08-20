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
- **Autenticação:** sessão protegida por identidade verificada;
- **Infraestrutura:** aplicação serverless compatível com Cloudflare Workers.

## Decisões de projeto

- separação entre interface, regras de negócio, persistência e rotas de API;
- fichas objetivas para reduzir o tempo entre uma pista e o contato com o responsável;
- filtros locais por espécie, situação, porte, bairro e cidade;
- proteção das operações de publicação e encerramento de alertas;
- armazenamento externo das fotografias para não sobrecarregar o banco de dados;
- experiência responsiva, acessível por computador ou celular.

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
git clone https://github.com/KaiqueKlingelSantos/encontrapet.git
cd encontrapet
npm ci
npm run dev
```

O servidor de desenvolvimento indicará o endereço local no terminal, normalmente `http://localhost:5173`.

No Windows, recomenda-se utilizar Git Bash ou WSL. No PowerShell, o servidor também pode ser iniciado com:

```powershell
$env:WRANGLER_LOG_PATH=".wrangler/wrangler.log"
npx vite
```

### Outros comandos

```bash
npm run build        # gera a versão de produção
npm run lint         # verifica o código
npm run db:generate  # gera migrações do banco
```

Para utilizar banco, upload e autenticação fora da infraestrutura de produção, configure bindings equivalentes a `DB` e `BUCKET` e um provedor de identidade compatível.

## Dados demonstrativos

Os alertas e contatos exibidos inicialmente são fictícios e servem apenas para demonstrar o fluxo do sistema. As fotografias demonstrativas utilizam imagens do Unsplash.

## Autor

**Kaique Klingel Santos e Felipe Gabriel - Projeto Integrador**  
Engenharia de Software — UNIFIO, Ourinhos/SP
