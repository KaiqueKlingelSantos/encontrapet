/** Identificação de quem opera o site. Preencha antes de publicar (aparece no rodapé e nas páginas legais). */
export const SITE = {
  operatorName: "PREENCHER: nome completo ou razão social",
  operatorDocument: "PREENCHER: CNPJ",
  operatorAddress: "PREENCHER: endereço para contato",
  contactEmail: "PREENCHER@exemplo.com",
  // Representante legal no Brasil (pessoa jurídica) e seu contato: Decreto 8.771/2016, art. 16-A.
  representative: "PREENCHER: razão social, CNPJ e contato do representante legal",
  city: "Ourinhos",
};

export const REASONS: Record<string, string> = {
  golpe: "Golpe ou pedido de dinheiro",
  falso: "Anúncio falso",
  "dados-pessoais": "Expõe meus dados pessoais",
  "foto-indevida": "Foto usada sem autorização",
  crime: "Conteúdo criminoso",
  outro: "Outro motivo",
};
