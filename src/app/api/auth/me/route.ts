import { NextResponse } from "next/server";
import { getSession } from "@/utils/auth";

/** Returns the signed-in user, so client components can know who is connected. */
export async function GET() {
  const session = await getSession();

  if (!session) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  return NextResponse.json({
    data: { id: session.userId, name: session.name, email: session.email, role: session.role },
  });
}
