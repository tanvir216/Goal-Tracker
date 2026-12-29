import mongoose from "mongoose";

// One document per user: notes, class routine, assignments, revisions, flashcards.
const NoteSchema = new mongoose.Schema({
  id: String, title: String, body: { type: String, default: "" },
  subject: { type: String, default: "" }, goalId: { type: String, default: "" },
  pinned: { type: Boolean, default: false }, updatedAt: { type: Number, default: 0 },
}, { _id: false });
const ClassSchema = new mongoose.Schema({
  id: String, subject: String, day: { type: Number, default: 0 },
  start: { type: String, default: "" }, end: { type: String, default: "" },
  room: { type: String, default: "" }, teacher: { type: String, default: "" },
}, { _id: false });
const AssignmentSchema = new mongoose.Schema({
  id: String, title: String, subject: { type: String, default: "" },
  due: { type: String, default: "" }, done: { type: Boolean, default: false },
}, { _id: false });
const RevisionSchema = new mongoose.Schema({
  id: String, topic: String, subject: { type: String, default: "" },
  stage: { type: Number, default: 0 }, due: { type: String, default: "" },
  done: { type: Boolean, default: false },
}, { _id: false });
const FlashcardSchema = new mongoose.Schema({
  id: String, subject: { type: String, default: "" },
  question: String, answer: String, known: { type: Boolean, default: false },
}, { _id: false });

const StudentSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true, index: true },
  notes: { type: [NoteSchema], default: [] },
  classes: { type: [ClassSchema], default: [] },
  assignments: { type: [AssignmentSchema], default: [] },
  revisions: { type: [RevisionSchema], default: [] },
  flashcards: { type: [FlashcardSchema], default: [] },
}, { timestamps: true });

export default mongoose.models.Student || mongoose.model("Student", StudentSchema);
