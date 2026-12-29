import { connectDB } from "@/lib/db";
import Student from "@/models/Student";
import { getCurrentUser, jsonError, serverError } from "@/lib/auth";
import { sanitizeStudent } from "@/lib/student";
import { checkRateLimit, rateLimitResponse } from "@/lib/ratelimit";

const empty = { notes: [], classes: [], assignments: [], revisions: [], flashcards: [] };

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Please log in first.", 401);
    await connectDB();
    const doc = await Student.findOne({ user: user._id }).lean();
    return Response.json({ student: doc ? sanitizeStudent(doc) : empty });
  } catch (e) { return serverError(e, "Could not load your student data. Please try again."); }
}

export async function PUT(req) {
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Please log in first.", 401);
    const limited = await checkRateLimit(req, "student-save", String(user._id), 120, 3600);
    if (!limited.ok) return rateLimitResponse(limited.retryAfter);
    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") return jsonError("Invalid data.");
    const clean = sanitizeStudent(body.student || body);
    await connectDB();
    const doc = await Student.findOneAndUpdate(
      { user: user._id },
      { $set: clean },
      { upsert: true, new: true },
    ).lean();
    return Response.json({ student: sanitizeStudent(doc) });
  } catch (e) { return serverError(e, "Could not save. Please try again."); }
}
