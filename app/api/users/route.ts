import { NextResponse } from "next/server";
import { jsonError } from "@/lib/api-error";
import { getDb } from "@/lib/mongodb";
import { hashPassword } from "@/lib/password";

type UserPayload = {
  username?: string;
  password?: string;
  documentNumber?: string;
};

type UserDocument = {
  username: string;
  passwordHash: string;
  documentNumber: string;
  createdAt: Date;
  updatedAt: Date;
};

function cleanPayload(payload: UserPayload) {
  const username = payload.username?.trim();
  const password = payload.password?.trim();
  const documentNumber = payload.documentNumber?.trim();

  if (!username || !password || !documentNumber) {
    return null;
  }

  return { username, password, documentNumber };
}

export async function POST(request: Request) {
  try {
    const payload = cleanPayload(await request.json());

    if (!payload) {
      return NextResponse.json(
        { message: "Usuario, contrasena y numero de documento son obligatorios." },
        { status: 400 }
      );
    }

    const db = await getDb();
    const users = db.collection<UserDocument>("users");
    await users.createIndex({ documentNumber: 1 }, { unique: true });

    const existingUser = await users.findOne({
      documentNumber: payload.documentNumber
    });

    if (existingUser) {
      return NextResponse.json(
        { message: "El usuario ya existe." },
        { status: 409 }
      );
    }

    const now = new Date();
    await users.insertOne({
      username: payload.username,
      documentNumber: payload.documentNumber,
      passwordHash: hashPassword(payload.password),
      createdAt: now,
      updatedAt: now
    });

    return NextResponse.json(
      {
        message: "Usuario creado correctamente.",
        user: {
          username: payload.username,
          documentNumber: payload.documentNumber
        }
      },
      { status: 201 }
    );
  } catch (error) {
    return jsonError(error, "No se pudo crear el usuario.");
  }
}
