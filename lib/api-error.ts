import { NextResponse } from "next/server";

export function jsonError(error: unknown, fallback = "Ocurrio un error inesperado.") {
  const message = error instanceof Error ? error.message : fallback;

  return NextResponse.json(
    {
      message,
      hint:
        "Revisa MONGODB_URI, MONGODB_DB, la red y que tu IP este permitida en MongoDB Atlas."
    },
    { status: 500 }
  );
}
