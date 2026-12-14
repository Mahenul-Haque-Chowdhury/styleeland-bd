import { NextResponse } from "next/server";

export function apiError(err: unknown, message = "Something went wrong") {
  console.error(err);
  return NextResponse.json({ error: message }, { status: 500 });
}
