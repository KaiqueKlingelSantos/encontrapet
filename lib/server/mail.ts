import type { Context } from "./context.ts";

/**
 * Avisos por e-mail (Decreto 8.771/2016, art. 16-E): confirmação de denúncia e comunicação de decisões.
 * Usa a API HTTP do Resend quando RESEND_API_KEY e MAIL_FROM estão configurados; sem eles, não envia nada.
 * Uma falha no envio nunca desfaz a ação do usuário: fica registrada no log para correção.
 */
export async function sendMail(context: Context, to: string | string[], subject: string, lines: string[]): Promise<boolean> {
  const { RESEND_API_KEY: key, MAIL_FROM: from } = context.env;
  const recipients = (Array.isArray(to) ? to : [to]).map((address) => address.trim()).filter(Boolean);
  if (!key || !from || !recipients.length) return false;
  const text = [...lines, "", "—", "EncontraPet", context.env.SITE_URL, "Mensagem automática. Não responda a este e-mail."].join("\n");
  try {
    const response = await context.fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
      body: JSON.stringify({ from, to: recipients, subject, text }),
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return true;
  } catch (error) {
    console.error("Falha ao enviar e-mail:", subject, error instanceof Error ? error.message : error);
    return false;
  }
}

export function adminEmails(context: Context): string[] {
  return (context.env.ADMIN_EMAILS ?? "").split(",").map((email) => email.trim()).filter(Boolean);
}

export const link = (context: Context, path: string) => new URL(path, context.env.SITE_URL).toString();
