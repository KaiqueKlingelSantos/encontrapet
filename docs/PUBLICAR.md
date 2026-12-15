# Como colocar o EncontraPet no ar

Requisitos: Node.js 22.18 ou superior (testado no 22 e no 26), Git, uma conta Cloudflare e uma conta Google.
Os comandos abaixo funcionam no Git Bash, no PowerShell e no terminal do VS Code. Diferenças do CMD estão indicadas.

## Roteiro rápido
1. Registrar o domínio (Registro.br) e apontar o DNS para a Cloudflare.
2. `npx wrangler login`, depois `npx wrangler d1 create encontrapet` e `npx wrangler r2 bucket create encontrapet-fotos`.
3. Criar o ID OAuth do Google (aplicativo da Web).
4. `npm run configurar`: pergunta seus dados, o domínio, o ID do Google e o `database_id`, confere CNPJ e e-mails, e preenche `lib/site.ts` e `wrangler.jsonc` (inclusive a ligação do domínio).
5. Seguir os passos que o assistente mostrar no final: redirecionamento no Google, segredos, `npm run db:remote` e `npm run deploy`.

Os itens abaixo explicam cada passo em detalhe.

## 1. Testar o que já existe
```bash
git clone https://github.com/KaiqueKlingelSantos/encontrapet.git
cd encontrapet
npm ci
npm run lint
npm run typecheck
npm test
npm run build
```
Os mesmos passos rodam no GitHub Actions a cada envio e a cada PR (Node 22 e 26). Não use `npm audit fix --force`: ele pode trocar versões principais e quebrar a compilação.

## 2. Criar os recursos na Cloudflare
```bash
npx wrangler login
npx wrangler d1 create encontrapet            # copie o database_id para wrangler.jsonc
npx wrangler r2 bucket create encontrapet-fotos
```
O R2 pode pedir uma forma de pagamento para ser ativado.

## 3. Login com Google
No Google Cloud Console, crie um "ID do cliente OAuth" do tipo aplicativo da Web, com os URIs de redirecionamento:
- `http://localhost:5173/auth/callback`
- `https://SEU-DOMINIO/auth/callback`

Configure a tela de consentimento com os links `/privacidade` e `/termos` e publique o app.

## 4. Preencher os dados
- `lib/site.ts`: responsável, CNPJ, endereço, e-mail e representante legal.
- `wrangler.jsonc`: `database_id`, `SITE_URL` (sem barra no final), `GOOGLE_CLIENT_ID`, `ADMIN_EMAILS`, `MAIL_FROM`.
- Segredos de produção (nunca no Git):
```bash
npx wrangler secret put GOOGLE_CLIENT_SECRET
npx wrangler secret put SESSION_SECRET
npx wrangler secret put RESEND_API_KEY   # avisos por e-mail (item 4.1)
```

### 4.1 Avisos por e-mail
O art. 16-E do Decreto 8.771/2016 exige confirmar o recebimento das denúncias e comunicar a decisão ao denunciante e ao autor. O site faz isso pelo [Resend](https://resend.com):
1. Crie a conta, verifique o seu domínio e gere uma chave de API.
2. Em `wrangler.jsonc`, preencha `MAIL_FROM` (ex.: `EncontraPet <avisos@seudominio.com.br>`).
3. Grave a chave com `npx wrangler secret put RESEND_API_KEY`.

O `npm run deploy` recusa publicar enquanto `MAIL_FROM` estiver com `PREENCHER`. Sem a chave, o site funciona, mas não envia e-mails: confira se ela foi gravada com `npx wrangler secret list`. Também são avisados os administradores, sobre denúncias, contestações e adoções novas, e os autores, sobre a análise da adoção.

### 4.2 Análise de visitas (opcional)
No painel da Cloudflare, abra **Web Analytics**, adicione o site e copie o token. Coloque em `wrangler.jsonc`, em `vars`, como `"CF_BEACON_TOKEN": "..."`. Não usa cookies, então não exige aviso de consentimento.

### 4.3 Cópias de segurança
O D1 já guarda o histórico recente (Time Travel). Para ter também uma cópia semanal:
1. Crie o bucket privado: `npx wrangler r2 bucket create encontrapet-backups`.
2. No painel do R2, crie uma regra de ciclo de vida que apague objetos com mais de 30 dias (prazo informado na Política de Privacidade).
3. Crie um token de API da Cloudflare com permissão de edição em D1 e R2.
4. No GitHub, em Settings → Secrets and variables → Actions, crie `CLOUDFLARE_API_TOKEN` e `CLOUDFLARE_ACCOUNT_ID`.
5. Rode o workflow **Backup do banco** uma vez pela aba Actions e confira o arquivo no bucket.

Para restaurar: `npx wrangler d1 execute encontrapet --remote --file=<arquivo.sql>` (descompacte antes).

## 5. Rodar no computador
```bash
cp .dev.vars.example .dev.vars   # no CMD: copy .dev.vars.example .dev.vars
npm run db:local   # aplica também as migrações novas, como a 0003
npm run dev                      # http://localhost:5173
```
A IA é executada nos servidores da Cloudflare mesmo em desenvolvimento (exige o login do passo 2). A câmera só abre em `localhost` ou em endereço `https`.

## 6. Publicar
```bash
npm run db:remote
npm run deploy
```
Depois, no painel da Cloudflare:
1. Ligue o domínio ao Worker (Workers > encontrapet > Domains & Routes) e use esse endereço em `SITE_URL`.
2. Em Rules > Transform Rules > Request Header, crie um cabeçalho dinâmico `x-client-port` com o valor `cf.edge.client_port` (registro da porta de origem, art. 15-A do Decreto 8.771/2016, incluído pelo Decreto 12.975/2026).
3. Ative alertas de uso e erros.

## 7. Conferir no celular
Login, câmera, publicação, compartilhamento no WhatsApp (a foto deve aparecer na prévia), pista, denúncia, `/admin` e exclusão de conta.

## 8. Testar a IA antes de divulgar
Junte pelo menos 30 pares de fotos diferentes do mesmo animal. Publique uma de cada par e procure com a outra. Anote em quantos casos o animal certo aparece entre os 8 primeiros. Só prometa reconhecimento na divulgação se o resultado for bom. O modelo é de uso geral, não foi feito para identificar animais individualmente.

## Custos e limites
- O plano gratuito de Workers limita o tempo de CPU por requisição. Se aparecer erro de CPU excedida, passe ao plano pago.
- A busca compara com os 500 alertas mais recentes da espécie. Acima disso, migre para o Vectorize.
- Há limites por usuário, por IP e um teto diário de 2.000 buscas por foto.

## Pendências legais (revisar com advogado e contador)
Este projeto não é aconselhamento jurídico.
- [ ] Revisar termos e política de privacidade.
- [ ] CNPJ para operar e emitir nota dos patrocínios. Para provedores de aplicação, o art. 16-A (incluído pelo Decreto 12.975/2026, em vigor desde 20/07/2026) exige representante legal no país constituído como pessoa jurídica, com contato visível. A autoridade pode prever regras diferentes para pequenos provedores (art. 16-P): confirme se já há norma.
- [ ] Configurar os avisos por e-mail (item 4.1) e confirmar com advogado se cobrem o art. 16-E. Denúncias sobre produtos da vitrine avisam só o denunciante: comunique a loja pelo contato do contrato.
- [ ] Rotina diária em `/admin`: aprovar adoções e analisar denúncias. Não há moderação automática de imagens nem bloqueio de usuários.
- [ ] Verificar normas municipais de Ourinhos sobre doação de animais.
- [ ] Contrato com cada loja da vitrine (responsabilidade pelos produtos, preços, prazos). Mesmo sem receber pagamentos, o site pode ser acionado por consumidores: confirme com advogado.
- [ ] Confirmar o alcance dos registros de acesso (hoje: login e ações; não cada página visitada).
- [ ] Registro das operações de tratamento e plano de resposta a incidentes (LGPD).
- [ ] Acordo por escrito com o coautor e verificação das regras da faculdade antes de faturar.

## Adoção
Cada anúncio fica "em análise" até ser aprovado em `/admin`. Antes de aprovar, confira foto, descrição, se não há cobrança e, no começo, se a pessoa ou ONG é conhecida.

## Vitrine de lojas
Cadastre o patrocínio em `/admin` com CNPJ, WhatsApp e endereço, depois os produtos (foto, descrição e preço enviados pela loja, com autorização de uso das imagens). Os produtos saem do ar quando o patrocínio termina. Ao renovar, cadastre um novo patrocínio e os produtos novamente.

## Primeiros patrocinadores
1. Faça um piloto gratuito e junte números reais (alertas, cliques, reencontros).
2. Ofereça a pet shops e clínicas um período curto com preço fechado.
3. Cadastre em `/admin` (CPF/CNPJ e prazo), receba por PIX com nota e mostre os cliques no fim do período.
