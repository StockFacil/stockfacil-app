import { NextResponse } from "next/server";
import { SESSION_COOKIE } from "@/utils/session";

export async function POST() {
  const response = NextResponse.json({ data: { loggedOut: true } });

  // Overwrite the cookie with an empty value that expires immediately.
  response.cookies.set(SESSION_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: 0,
  });

  return response;
}
