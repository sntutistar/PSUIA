import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { jsonError } from "@/lib/api-error";
import { getDb } from "@/lib/mongodb";

export type AgendaEvent = {
  _id?: ObjectId;
  title: string;
  description: string;
  date: string;
  time: string;
  category: string;
  completed: boolean;
  userDocumentNumber: string;
  createdAt: Date;
  updatedAt: Date;
};

type EventPayload = {
  title?: string;
  description?: string;
  date?: string;
  time?: string;
  category?: string;
  completed?: boolean;
  userDocumentNumber?: string;
};

function cleanPayload(payload: EventPayload) {
  const title = payload.title?.trim();
  const date = payload.date?.trim();
  const userDocumentNumber = payload.userDocumentNumber?.trim();

  if (!title || !date || !userDocumentNumber) {
    return null;
  }

  return {
    title,
    description: payload.description?.trim() ?? "",
    date,
    time: payload.time?.trim() ?? "",
    category: payload.category?.trim() ?? "Personal",
    completed: Boolean(payload.completed),
    userDocumentNumber
  };
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const userDocumentNumber = searchParams.get("userDocumentNumber")?.trim();

    if (!userDocumentNumber) {
      return NextResponse.json(
        { message: "El numero de documento del usuario es obligatorio." },
        { status: 400 }
      );
    }

    const db = await getDb();
    const events = await db
      .collection<AgendaEvent>("events")
      .find({ userDocumentNumber })
      .sort({ date: 1, time: 1, createdAt: -1 })
      .toArray();

    return NextResponse.json(events);
  } catch (error) {
    return jsonError(error, "No se pudo cargar la agenda.");
  }
}

export async function POST(request: Request) {
  try {
    const payload = cleanPayload(await request.json());

    if (!payload) {
      return NextResponse.json(
        { message: "El titulo, la fecha y el usuario son obligatorios." },
        { status: 400 }
      );
    }

    const now = new Date();
    const db = await getDb();
    const result = await db.collection<AgendaEvent>("events").insertOne({
      ...payload,
      createdAt: now,
      updatedAt: now
    });

    return NextResponse.json({ _id: result.insertedId, ...payload }, { status: 201 });
  } catch (error) {
    return jsonError(error, "No se pudo guardar el evento.");
  }
}
