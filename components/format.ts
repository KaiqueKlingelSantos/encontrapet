/** Datas no formato brasileiro (usável no servidor e no navegador). */
export const date = (value: string | number) =>
  new Date(typeof value === "string" ? `${value}T12:00:00` : value).toLocaleDateString("pt-BR");
