<div align="center">
  <img src="./public/logo-encontrapet.png" width="132" alt="Logo do EncontraPet" />

  # EncontraPet

  **Uma rede local para aproximar animais perdidos de quem pode ajudá-los a voltar para casa.**

  Projeto Integrador · Engenharia de Software · UNIFIO
</div>

![Prévia da plataforma EncontraPet](./public/og.png)

## Sobre o projeto

O EncontraPet é uma plataforma web colaborativa para publicar, consultar e acompanhar alertas de animais desaparecidos ou avistados em Ourinhos e região.

A proposta surgiu da necessidade de concentrar informações que normalmente ficam espalhadas em grupos e redes sociais. Cada alerta reúne fotografia, características do animal, localização, situação e um canal direto de contato com a pessoa responsável.

> **Status:** MVP em desenvolvimento, com dados demonstrativos e estrutura preparada para persistência, upload de imagens e autenticação.

## O que a plataforma oferece

- consulta de animais desaparecidos e avistados;
- pesquisa por nome, raça, cor, bairro e cidade;
- filtros por situação, espécie e porte;
- página individual para cada alerta;
- contato com a pessoa responsável pelo WhatsApp;
- envio de informações sobre possíveis avistamentos;
- publicação guiada de alertas em três etapas;
- área para acompanhamento das próprias publicações;
- atualização do alerta quando o animal é reencontrado;
- interface responsiva para computador e celular.

## Tecnologias e responsabilidades

| Camada | Tecnologias | Responsabilidade |
|---|---|---|
| Interface | React 19, TypeScript e Vinext | Páginas, componentes, formulários e experiência do usuário |
| Estilos | CSS responsivo | Identidade visual, acessibilidade e adaptação para dispositivos móveis |
| API | Cloudflare Workers | Rotas, validações e regras de negócio |
| Dados | Cloudflare D1 e Drizzle ORM | Modelo relacional e persistência dos alertas |
| Arquivos | Cloudflare R2 | Armazenamento das fotografias |
| Qualidade | ESLint e testes com Node.js | Padronização e verificação do projeto |

## Arquitetura

```mermaid
flowchart TD
    A[Interface React] --> B[Rotas da aplicação]
    B --> C[Regras de negócio]
    C --> D[(Cloudflare D1)]
    C --> E[(Cloudflare R2)]
    B --> F[Autenticação]
```

A estrutura separa a interface, as regras de negócio, a persistência e as rotas de API. Essa divisão facilita manutenção, testes e evolução do produto.

```text
app/
├── animais/          # busca, filtros e fichas dos animais
├── api/              # alertas, atualização de status e uploads
├── meus-anuncios/    # acompanhamento das publicações
├── publicar/         # cadastro de desaparecimento ou avistamento
├── globals.css       # identidade visual e responsividade
└── page.tsx          # página inicial

db/
├── index.ts          # conexão com o banco
└── schema.ts         # modelo relacional dos alertas
```

## Executando localmente

### Requisitos

- Git;
- Node.js 22.13 ou superior;
- npm.

### Bash, Git Bash ou WSL

```bash
git clone https://github.com/KaiqueKlingelSantos/encontrapet.git
cd encontrapet
cp .env.example .env.local
npm ci
npm run dev
```

### PowerShell

```powershell
git clone https://github.com/KaiqueKlingelSantos/encontrapet.git
cd encontrapet
Copy-Item .env.example .env.local
npm ci
npm run dev
```

O terminal exibirá o endereço da aplicação, normalmente `http://localhost:5173`.

## Comandos disponíveis

| Comando | Finalidade |
|---|---|
| `npm run dev` | inicia o ambiente de desenvolvimento |
| `npm run build` | gera a versão de produção |
| `npm run lint` | analisa a padronização do código |
| `npm test` | executa o build e os testes automatizados |
| `npm run db:generate` | gera as migrações do banco de dados |

## Configuração do ambiente

O arquivo `.env.example` documenta as variáveis necessárias para execução. Para utilizar persistência, upload e autenticação fora da infraestrutura configurada, é necessário fornecer bindings equivalentes a `DB` e `BUCKET`, além de um provedor de identidade compatível.

Os animais, contatos e ocorrências iniciais são fictícios e existem somente para demonstrar o funcionamento da plataforma.

## Próximas etapas

- [ ] ampliar a cobertura de testes;
- [ ] adicionar notificações regionais;
- [ ] integrar visualização por mapa;
- [ ] criar um painel para ONGs e entidades parceiras;
- [ ] documentar o processo de implantação independente.

## Autores

**Kaique Klingel Santos e Felipe Gabriel**  
Projeto Integrador — 6º semestre de Engenharia de Software  
UNIFIO — Ourinhos/SP
