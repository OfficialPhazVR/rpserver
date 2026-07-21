import type { Config, Context } from "@netlify/functions";
import { eq } from "drizzle-orm";
import { Resend } from "resend";
import { db } from "../../db/index.js";
import { applications } from "../../db/schema.js";
import { departmentLabels, errorResponse, isAdmin, unauthorized } from "../../lib/applications.js";

async function sendDecisionEmail(application: typeof applications.$inferSelect, status: string) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.APPLICATION_EMAIL_FROM;

  if (!apiKey || !from) {
    throw new Error("Decision email is not configured.");
  }

  const accepted = status === "accepted";
  const headline = accepted ? "Well done — you made it!" : "Application update";
  const message = accepted
    ? "Well done you made it!"
    : "You have not joined the team, sorry.";
  const department = departmentLabels[application.department] || application.department;
  const resend = new Resend(apiKey);
  const { error } = await resend.emails.send({
    from,
    to: application.email,
    subject: `${department}: ${headline}`,
    text: `${message}\n\nDepartment: ${department}`,
    html: `<h1>${headline}</h1><p>${message}</p><p><strong>Department:</strong> ${department}</p>`,
  });

  if (error) throw new Error(error.message);
}

export default async (request: Request, context: Context) => {
  if (!isAdmin(request)) return unauthorized();

  try {
    const id = context.params.id;
    if (!id) return Response.json({ error: "Application not found." }, { status: 404 });

    const [application] = await db.select()
      .from(applications)
      .where(eq(applications.id, id))
      .limit(1);

    if (!application) return Response.json({ error: "Application not found." }, { status: 404 });

    if (request.method === "DELETE") {
      await db.delete(applications).where(eq(applications.id, id));
      return new Response(null, { status: 204 });
    }

    if (request.method !== "PATCH") {
      return Response.json({ error: "Method not allowed." }, { status: 405 });
    }

    const body = await request.json();
    const status = String(body.status || "");
    if (!["pending", "accepted", "denied"].includes(status)) {
      return Response.json({ error: "Invalid application status." }, { status: 400 });
    }

    if (status === "accepted" || status === "denied") {
      await sendDecisionEmail(application, status);
    }

    await db.update(applications)
      .set({ status, decidedAt: status === "pending" ? null : new Date() })
      .where(eq(applications.id, id));

    return Response.json({ status });
  } catch (error) {
    if (error instanceof Error && error.message === "Decision email is not configured.") {
      return Response.json({
        error: "Email is not configured. Add RESEND_API_KEY and APPLICATION_EMAIL_FROM in Netlify before accepting or denying.",
      }, { status: 503 });
    }
    return errorResponse(error);
  }
};

export const config: Config = {
  path: "/api/applications/:id",
};
