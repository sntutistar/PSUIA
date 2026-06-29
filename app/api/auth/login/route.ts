import { NextResponse } from "next/server";
import { jsonError } from "@/lib/api-error";
import { getDb } from "@/lib/mongodb";
import { verifyPassword } from "@/lib/password";

type LoginPayload = {
  username?: string;
  password?: string;
};

type UserDocument = {
  username: string;
  passwordHash: string;
  documentNumber: string;
};

export async function POST(request: Request) {
  try {
    const payload = (await request.json()) as LoginPayload;
    const username = payload.username?.trim();
    const password = payload.password?.trim();

    if (!username || !password) {
      return NextResponse.json(
        { message: "Usuario y contrasena son obligatorios." },
        { status: 400 }
      );
    }

    const db = await getDb();
    const user = await db.collection<UserDocument>("users").findOne({ username });

    if (!user || !verifyPassword(password, user.passwordHash)) {
      return NextResponse.json(
        { message: "Usuario o contrasena incorrectos." },
        { status: 401 }
      );
    }

    return NextResponse.json({
      message: "Inicio de sesion correcto.",
      user: {
        username: user.username,
        documentNumber: user.documentNumber
      }
    });
  } catch (error) {
    return jsonError(error, "No se pudo iniciar sesion.");
  }
}
