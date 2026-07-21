import type { Config } from "@netlify/functions";
import { desc } from "drizzle-orm";
import { db } from "../../db/index.js";
import { applications } from "../../db/schema.js";
import {
  departmentLabels,
  errorResponse,
  isAdmin,
  serializeApplication,
  unauthorized,
} from "../../lib/applications.js";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default async (request: Request) => {
  try {
    if (request.method === "GET") {
      if (!isAdmin(request)) return unauthorized();

      const records = await db.select()
        .from(applications)
        .orderBy(desc(applications.submittedAt));

      return Response.json({ applications: records.map(serializeApplication) });
    }

    if (request.method === "DELETE") {
      if (!isAdmin(request)) return unauthorized();
      await db.delete(applications);
      return new Response(null, { status: 204 });
    }

    if (request.method !== "POST") {
      return Response.json({ error: "Method not allowed." }, { status: 405 });
    }

    const body = await request.json();
    const department = String(body.department || "");
    const email = String(body.email || "").trim().toLowerCase();
    const discordName = String(body.discordName || "").trim();
    const ingameName = String(body.ingameName || "").trim();
    const answers = body.answers && typeof body.answers === "object" ? body.answers : null;

    if (!departmentLabels[department] || !emailPattern.test(email) || !discordName || !answers) {
      return Response.json({ error: "Please complete all required application fields." }, { status: 400 });
    }

    const record = {
      id: crypto.randomUUID(),
      department,
      email,
      discordName,
      ingameName,
      answers: Object.fromEntries(
        Object.entries(answers).map(([key, value]) => [String(key), String(value ?? "")]),
      ),
    };

    await db.insert(applications).values(record);
    return Response.json({ id: record.id }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
};

export const config: Config = {
  path: "/api/applications",
};
