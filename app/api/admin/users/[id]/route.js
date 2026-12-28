import { connectDB } from "@/lib/db";
import User from "@/models/User";
import Goal from "@/models/Goal";
import {
  getCurrentUser,
  jsonError,
  publicUser,
  isAdminEmail,
  serverError,
} from "@/lib/auth";

const ID_RE = /^[a-f\d]{24}$/i;

async function requireAdmin() {
  const me = await getCurrentUser();
  if (!me) return { error: jsonError("Please log in first.", 401) };
  if (me.role !== "admin") return { error: jsonError("Admin only.", 403) };
  return { me };
}

function isProtectedAdmin(user) {
  return isAdminEmail(user.email) && user.emailVerified !== false;
}

export async function GET(req, { params }) {
  try {
    const { error } = await requireAdmin();
    if (error) return error;
    const { id } = await params;
    if (!ID_RE.test(id)) return jsonError("User not found.", 404);
    await connectDB();
    const user = await User.findById(id)
      .select("-passwordHash -otpHash -resetOtpHash -shareTokenHash")
      .lean();
    if (!user) return jsonError("User not found.", 404);
    const passwordOwner = await User.findOne({
      _id: id,
      passwordHash: { $nin: ["", null] },
    })
      .select("_id")
      .lean();
    const goals = await Goal.find({ user: id }).sort({ createdAt: 1 }).lean();
    const weekFrom = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 10);
    const summary = goals.map((g) => {
      const days = g.days || [];
      return {
        id: String(g._id),
        title: g.title,
        icon: g.icon,
        category: g.category,
        startDate: g.startDate || "",
        endDate: g.endDate || "",
        dailyTargetMinutes: g.dailyTargetMinutes,
        archived: !!g.archived,
        totalMinutes: days.reduce((s, d) => s + (d.totalMinutes || 0), 0),
        minutesThisWeek: days
          .filter((d) => d.date >= weekFrom)
          .reduce((s, d) => s + (d.totalMinutes || 0), 0),
        activeDays: days.filter((d) => (d.totalMinutes || 0) > 0).length,
        milestonesDone: (g.milestones || []).filter((m) => m.done).length,
        milestonesTotal: (g.milestones || []).length,
        topicsDone: (g.topics || []).filter((t) => t.done).length,
        topicsTotal: (g.topics || []).length,
        lastDay: days.length ? days[days.length - 1].date : "",
      };
    });
    return Response.json({
      user: { ...publicUser(user), hasPassword: !!passwordOwner },
      goals: summary,
    });
  } catch (e) {
    return serverError(e, "Could not load this user. Please try again.");
  }
}

export async function PATCH(req, { params }) {
  try {
    const { me, error } = await requireAdmin();
    if (error) return error;
    const { id } = await params;
    if (!ID_RE.test(id)) return jsonError("User not found.", 404);
    const body = await req.json().catch(() => ({}));
    await connectDB();
    const user = await User.findById(id);
    if (!user) return jsonError("User not found.", 404);
    const isSelf = String(me._id) === id;
    const protectedAdmin = isProtectedAdmin(user);

    if ("role" in body) {
      if (!["user", "admin"].includes(body.role))
        return jsonError("Role must be user or admin.");
      if (body.role === "admin" && user.emailVerified === false) {
        return jsonError(
          "This user's email is not verified yet, so they cannot be made admin.",
        );
      }
      if (isSelf && body.role !== "admin")
        return jsonError("You cannot remove your own admin role.");
      if (protectedAdmin && body.role !== "admin")
        return jsonError(
          "This email is in ADMIN_EMAILS, so it always stays admin.",
        );
      user.role = body.role;
    }
    if ("disabled" in body) {
      if (typeof body.disabled !== "boolean")
        return jsonError("disabled must be true or false.");
      if (isSelf && body.disabled)
        return jsonError("You cannot disable your own account.");
      if (protectedAdmin && body.disabled)
        return jsonError(
          "This email is in ADMIN_EMAILS, so it cannot be disabled.",
        );
      if (body.disabled && !user.disabled)
        user.tokenVersion = (user.tokenVersion || 0) + 1;
      user.disabled = body.disabled;
    }
    if (!("role" in body) && !("disabled" in body))
      return jsonError("Nothing to update.");
    await user.save();
    return Response.json({ user: publicUser(user) });
  } catch (e) {
    return serverError(e, "Could not update this user. Please try again.");
  }
}

export async function DELETE(req, { params }) {
  try {
    const { me, error } = await requireAdmin();
    if (error) return error;
    const { id } = await params;
    if (!ID_RE.test(id)) return jsonError("User not found.", 404);
    if (String(me._id) === id)
      return jsonError(
        "You cannot delete your own account from the admin panel. Use Settings instead.",
      );
    await connectDB();
    const user = await User.findById(id);
    if (!user) return jsonError("User not found.", 404);
    if (isProtectedAdmin(user))
      return jsonError(
        "This email is in ADMIN_EMAILS, so it cannot be deleted here.",
      );
    const deletedGoals = await Goal.deleteMany({ user: id });
    await User.deleteOne({ _id: id });
    return Response.json({
      ok: true,
      deletedGoals: deletedGoals.deletedCount || 0,
    });
  } catch (e) {
    return serverError(e, "Could not delete this user. Please try again.");
  }
}
