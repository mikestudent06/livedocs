import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Temporary no-op middleware while auth is disabled.
export default function middleware(_req: NextRequest) {
  return NextResponse.next();
}