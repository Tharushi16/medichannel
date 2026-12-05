import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(
    {
      // Read this at request time so Docker/Heroku runtime config vars work
      // without rebuilding the browser bundle.
      websocketUrl: process.env.NEXT_PUBLIC_WS_URL || process.env.NEXT_PUBLIC_QUEUE_WS_URL || ""
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
