import mongoose from "mongoose";

// One document per user: student + academic/career/developer/finance data.
const sub = (fields) => new mongoose.Schema(fields, { _id: false });
const NoteSchema = sub({
  id: String, title: String, body: { type: String, default: "" },
  subject: { type: String, default: "" }, goalId: { type: String, default: "" },
  pinned: { type: Boolean, default: false }, updatedAt: { type: Number, default: 0 },
});
const ClassSchema = sub({
  id: String, subject: String, day: { type: Number, default: 0 },
  start: { type: String, default: "" }, end: { type: String, default: "" },
  room: { type: String, default: "" }, teacher: { type: String, default: "" },
});
const AssignmentSchema = sub({
  id: String, title: String, subject: { type: String, default: "" },
  course: { type: String, default: "" }, due: { type: String, default: "" },
  done: { type: Boolean, default: false }, status: { type: String, default: "pending" },
  priority: { type: String, default: "normal" }, link: { type: String, default: "" },
  archived: { type: Boolean, default: false },
});
const RevisionSchema = sub({
  id: String, topic: String, subject: { type: String, default: "" },
  stage: { type: Number, default: 0 }, due: { type: String, default: "" },
  done: { type: Boolean, default: false },
});
const FlashcardSchema = sub({
  id: String, subject: { type: String, default: "" },
  question: String, answer: String, known: { type: Boolean, default: false },
});
const CourseSchema = sub({
  id: String, name: String, code: { type: String, default: "" },
  credit: { type: Number, default: 3 }, teacher: { type: String, default: "" },
  semester: { type: String, default: "" },
  totalClasses: { type: Number, default: 0 }, present: { type: Number, default: 0 },
  gradePoint: { type: Number, default: 0 },
});
const SemesterSchema = sub({
  id: String, name: String, gpa: { type: Number, default: 0 }, credits: { type: Number, default: 0 },
});
const StudySessionSchema = sub({
  id: String, date: String, subject: String,
  planned: { type: Number, default: 0 }, actual: { type: Number, default: 0 },
  note: { type: String, default: "" },
});
const CareerSchema = sub({
  id: String, type: { type: String, default: "job" }, title: String,
  org: { type: String, default: "" }, deadline: { type: String, default: "" },
  status: { type: String, default: "saved" }, link: { type: String, default: "" },
  note: { type: String, default: "" },
});
const DevItemSchema = sub({
  id: String, type: { type: String, default: "other" }, title: String,
  link: { type: String, default: "" }, progress: { type: Number, default: 0 },
  done: { type: Boolean, default: false }, note: { type: String, default: "" },
});
const FinanceSchema = sub({
  id: String, type: { type: String, default: "expense" }, title: String,
  category: { type: String, default: "" }, amount: { type: Number, default: 0 }, date: String,
});

const StudentSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true, index: true },
  notes: { type: [NoteSchema], default: [] },
  classes: { type: [ClassSchema], default: [] },
  assignments: { type: [AssignmentSchema], default: [] },
  revisions: { type: [RevisionSchema], default: [] },
  flashcards: { type: [FlashcardSchema], default: [] },
  academicProfile: {
    type: sub({
      university: { type: String, default: "" }, department: { type: String, default: "" },
      semester: { type: String, default: "" }, targetCgpa: { type: Number, default: 0 },
      attendanceTarget: { type: Number, default: 75 },
      github: { type: String, default: "" }, leetcode: { type: String, default: "" },
      monthlyBudget: { type: Number, default: 0 }, dailyStudyTarget: { type: Number, default: 120 },
    }),
    default: () => ({}),
  },
  courses: { type: [CourseSchema], default: [] },
  semesters: { type: [SemesterSchema], default: [] },
  studySessions: { type: [StudySessionSchema], default: [] },
  career: { type: [CareerSchema], default: [] },
  devItems: { type: [DevItemSchema], default: [] },
  finance: { type: [FinanceSchema], default: [] },
  notificationsRead: { type: [String], default: [] },
}, { timestamps: true });

export default mongoose.models.Student || mongoose.model("Student", StudentSchema);
