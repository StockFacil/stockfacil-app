import { NextResponse } from "next/server";
import { compare } from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/utils/prisma";
import { createSessionToken, SESSION_COOKIE, SESSION_MAX_AGE } from "@/utils/session";

// SEG-01: input is validated on the server, even if the form already validated it.
const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  password: z.string().min(1).max(128),
});

// Same message for "user not found" and "wrong password",
// so the response does not reveal which emails exist.
const INVALID_CREDENTIALS = "Invalid email or password";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Please enter a valid email and password" }, { status: 400 });
  }

  try {
    const { email, password } = parsed.data;
    const user = await prisma.user.findUnique({ where: { email } });
    const passwordMatches = user ? await compare(password, user.passwordHash) : false;

    if (!user || !passwordMatches) {
      return NextResponse.json({ error: INVALID_CREDENTIALS }, { status: 401 });
    }

    const token = await createSessionToken({
      userId: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    });

    const response = NextResponse.json({
      data: { id: user.id, name: user.name, email: user.email, role: user.role },
    });

    // SEG-02 / SEG-07: the session cookie is not readable from JavaScript (httpOnly),
    // only travels over HTTPS in production (secure) and is never sent by other sites (sameSite).
    response.cookies.set(SESSION_COOKIE, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      path: "/",
      maxAge: SESSION_MAX_AGE,
    });

    return response;
  } catch (error) {
    // SEG-06: log the details on the server, return a generic message to the client.
    console.error("Login failed:", error);
    return NextResponse.json({ error: "Unexpected error. Please try again later." }, { status: 500 });
  }
}
