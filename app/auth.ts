import { headers } from "next/headers";
import { redirect } from "next/navigation";

export type AuthenticatedUser = {
  displayName: string;
  email: string;
  fullName: string | null;
};

const USER_EMAIL_HEADER =
  process.env.AUTH_USER_EMAIL_HEADER ?? "x-authenticated-user-email";
const USER_FULL_NAME_HEADER =
  process.env.AUTH_USER_NAME_HEADER ?? "x-authenticated-user-name";
const USER_FULL_NAME_ENCODING_HEADER =
  process.env.AUTH_USER_NAME_ENCODING_HEADER ?? "x-authenticated-user-name-encoding";
const PERCENT_ENCODED_UTF8 = "percent-encoded-utf8";
const SIGN_IN_PATH = process.env.AUTH_SIGN_IN_PATH ?? "/login";
const SIGN_OUT_PATH = process.env.AUTH_SIGN_OUT_PATH ?? "/logout";
const CALLBACK_PATH = process.env.AUTH_CALLBACK_PATH ?? "/auth/callback";

export async function getCurrentUser(): Promise<AuthenticatedUser | null> {
  const requestHeaders = await headers();
  const email = requestHeaders.get(USER_EMAIL_HEADER);
  if (!email) return null;

  const encodedFullName = requestHeaders.get(USER_FULL_NAME_HEADER);
  const fullName =
    encodedFullName &&
    requestHeaders.get(USER_FULL_NAME_ENCODING_HEADER) === PERCENT_ENCODED_UTF8
      ? safeDecodeURIComponent(encodedFullName)
      : encodedFullName;

  return {
    displayName: fullName ?? email,
    email,
    fullName,
  };
}

export async function requireUser(returnTo: string): Promise<AuthenticatedUser> {
  const user = await getCurrentUser();
  if (user) return user;
  redirect(signInPath(returnTo));
}

export function signInPath(returnTo: string): string {
  const safeReturnTo = safeRelativeReturnPath(returnTo);
  return `${SIGN_IN_PATH}?return_to=${encodeURIComponent(safeReturnTo)}`;
}

export function signOutPath(returnTo = "/"): string {
  const safeReturnTo = safeRelativeReturnPath(returnTo);
  return `${SIGN_OUT_PATH}?return_to=${encodeURIComponent(safeReturnTo)}`;
}

function safeRelativeReturnPath(value: string): string {
  if (!value.startsWith("/") || value.startsWith("//")) return "/";
  let url: URL;
  try {
    url = new URL(value, "https://app.local");
  } catch {
    return "/";
  }
  if (url.origin !== "https://app.local") return "/";
  if ([SIGN_IN_PATH, SIGN_OUT_PATH, CALLBACK_PATH].includes(url.pathname)) return "/";
  return `${url.pathname}${url.search}${url.hash}`;
}

function safeDecodeURIComponent(value: string): string | null {
  try {
    return decodeURIComponent(value);
  } catch {
    return null;
  }
}
