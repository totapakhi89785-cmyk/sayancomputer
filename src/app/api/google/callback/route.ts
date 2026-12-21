import { NextRequest, NextResponse } from "next/server";
import { saveGoogleRefreshToken } from "@/lib/google-drive";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const state = request.nextUrl.searchParams.get("state");
  const savedState = request.cookies.get("sayan_google_oauth_state")?.value;
  const googleError = request.nextUrl.searchParams.get("error");
  const fail = (message: string) => {
    const response = NextResponse.redirect(new URL("/admin?drive=error", request.url));
    response.cookies.delete("sayan_google_oauth_state");
    return response;
  };
  if (googleError || !code || !state || !savedState || state !== savedState) return fail("Google authorization was cancelled or could not be verified.");
  try {
    const redirectUri = process.env.GOOGLE_REDIRECT_URI || "https://sayancomputer.vercel.app/api/google/callback";
    const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ code, client_id: process.env.GOOGLE_CLIENT_ID!, client_secret: process.env.GOOGLE_CLIENT_SECRET!, redirect_uri: redirectUri, grant_type: "authorization_code" }),
      cache: "no-store",
    });
    const tokens = await tokenResponse.json();
    if (!tokenResponse.ok || !tokens.refresh_token) throw new Error("Google did not return a refresh token. Reconnect and approve access.");
    const profileResponse = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", { headers: { Authorization: `Bearer ${tokens.access_token}` }, cache: "no-store" });
    const profile = await profileResponse.json();
    await saveGoogleRefreshToken(tokens.refresh_token, profile.email || "Google account");
    const response = NextResponse.redirect(new URL("/admin?drive=connected", request.url));
    response.cookies.delete("sayan_google_oauth_state");
    return response;
  } catch (error) {
    console.error("[Google Drive OAuth]", error);
    return fail("Google Drive connection failed. Check setup and try again.");
  }
}
