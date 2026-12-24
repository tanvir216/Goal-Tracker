import { getCurrentUser, publicUser } from "@/lib/auth";
export async function GET() {
  try {
    const user = await getCurrentUser();
    return Response.json({ user: user ? publicUser(user) : null });
  } catch { return Response.json({ user: null }); }
}
