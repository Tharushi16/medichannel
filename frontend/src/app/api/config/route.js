import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(
    {
      // Read this at request time so Docker/Heroku runtime config vars work
      // without rebuilding the browser bundle.
      websocketUrl: process.env.NEXT_PUBLIC_WS_URL || process.env.NEXT_PUBLIC_QUEUE_WS_URL || "",
      appName: process.env.NEXT_PUBLIC_APP_NAME || "MediChannel",
      hospitalName: process.env.NEXT_PUBLIC_HOSPITAL_NAME || "Hospital"
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
