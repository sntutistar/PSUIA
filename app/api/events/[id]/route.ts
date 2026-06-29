import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { jsonError } from "@/lib/api-error";
import { getDb } from "@/lib/mongodb";
import type { AgendaEvent } from "../route";

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

function getObjectId(id: string) {
  return ObjectId.isValid(id) ? new ObjectId(id) : null;
}

export async function PATCH(request: Request, { params }: RouteContext) {
  try {
    const { id } = await params;
    const objectId = getObjectId(id);

    if (!objectId) {
      return NextResponse.json({ message: "Id invalido." }, { status: 400 });
    }

    const payload = await request.json();
    const userDocumentNumber =
      typeof payload.userDocumentNumber === "string"
        ? payload.userDocumentNumber.trim()
        : "";

    if (!userDocumentNumber) {
      return NextResponse.json(
        { message: "El numero de documento del usuario es obligatorio." },
        { status: 400 }
      );
    }

    const update = {
      ...(typeof payload.title === "string" && { title: payload.title.trim() }),
      ...(typeof payload.description === "string" && {
        description: payload.description.trim()
      }),
      ...(typeof payload.date === "string" && { date: payload.date.trim() }),
      ...(typeof payload.time === "string" && { time: payload.time.trim() }),
      ...(typeof payload.category === "string" && {
        category: payload.category.trim()
      }),
      ...(typeof payload.completed === "boolean" && {
        completed: payload.completed
      }),
      updatedAt: new Date()
    };

    const db = await getDb();
    const result = await db
      .collection<AgendaEvent>("events")
      .findOneAndUpdate(
        { _id: objectId, userDocumentNumber },
        { $set: update },
        { returnDocument: "after" }
      );

    if (!result) {
      return NextResponse.json({ message: "Evento no encontrado." }, { status: 404 });
    }

    return NextResponse.json(result);
  } catch (error) {
    return jsonError(error, "No se pudo actualizar el evento.");
  }
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  try {
    const { id } = await params;
    const objectId = getObjectId(id);

    if (!objectId) {
      return NextResponse.json({ message: "Id invalido." }, { status: 400 });
    }

    const { searchParams } = new URL(_request.url);
    const userDocumentNumber = searchParams.get("userDocumentNumber")?.trim();

    if (!userDocumentNumber) {
      return NextResponse.json(
        { message: "El numero de documento del usuario es obligatorio." },
        { status: 400 }
      );
    }

    const db = await getDb();
    const result = await db
      .collection<AgendaEvent>("events")
      .deleteOne({ _id: objectId, userDocumentNumber });

    if (!result.deletedCount) {
      return NextResponse.json({ message: "Evento no encontrado." }, { status: 404 });
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    return jsonError(error, "No se pudo eliminar el evento.");
  }
}
