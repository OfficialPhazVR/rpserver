import { timingSafeEqual } from "node:crypto";

export const departmentLabels: Record<string, string> = {
  staff: "Staff Team",
  sheriff: "Sheriff's Office",
  secretService: "Secret Service",
};

export function isAdmin(request: Request) {
  const expected = process.env.ADMIN_CODE || "9843";
  const received = request.headers.get("x-admin-code") || "";
  const expectedBuffer = Buffer.from(expected);
  const receivedBuffer = Buffer.from(received);

  return expectedBuffer.length === receivedBuffer.length
    && timingSafeEqual(expectedBuffer, receivedBuffer);
}

export function unauthorized() {
  return Response.json({ error: "Incorrect admin code." }, { status: 401 });
}

export function errorResponse(error: unknown) {
  console.error(error);
  return Response.json({ error: "Something went wrong. Please try again." }, { status: 500 });
}

export function serializeApplication(application: {
  id: string;
  department: string;
  email: string;
  discordName: string;
  ingameName: string;
  answers: Record<string, string>;
  status: string;
  submittedAt: Date;
}) {
  return {
    id: application.id,
    dept: application.department,
    email: application.email,
    name: application.discordName,
    ingame: application.ingameName,
    answers: application.answers,
    status: application.status,
    timestamp: application.submittedAt.toISOString(),
  };
}
