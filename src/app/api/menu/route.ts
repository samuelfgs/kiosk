import { NextResponse } from "next/server";
import { getMenu } from "@/lib/menu";

export async function GET() {
  try {
    return NextResponse.json({
      items: await getMenu(),
      updatedAt: new Date().toISOString(),
    });
  } catch {
    return NextResponse.json(
      { error: "We couldn't load the menu. Please try again." },
      { status: 503 },
    );
  }
}
