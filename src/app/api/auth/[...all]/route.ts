import { connection } from "next/server";
import { getAuth } from "@/lib/auth/auth";

// Better Auth's endpoints, including the Google callback: /api/auth/callback/google
export async function GET(request: Request) {
  await connection(); // per request, never prerendered
  return getAuth().handler(request);
}

export async function POST(request: Request) {
  return getAuth().handler(request);
}
