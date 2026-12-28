import mongoose from "mongoose";

const BlockSchema = new mongoose.Schema({
  id: String, title: String, minutes: { type: Number, default: 30 },
}, { _id: false });

const DaySchema = new mongoose.Schema({
  date: String,
  done: { type: [String], default: [] },
  minutes: { type: mongoose.Schema.Types.Mixed, default: {} },
  doneAt: { type: mongoose.Schema.Types.Mixed, default: {} },
  totalMinutes: { type: Number, default: 0 },
  note: { type: String, default: "" },
  mood: { type: String, default: "" },
  diary: { type: String, default: "" },
}, { _id: false });

const MilestoneSchema = new mongoose.Schema({
  id: String, title: String, date: String, done: { type: Boolean, default: false }, completedAt: String,
}, { _id: false });

const TopicSchema = new mongoose.Schema({
  id: String, title: String, done: { type: Boolean, default: false },
}, { _id: false });

const GoalSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  title: { type: String, required: true, trim: true },
  category: { type: String, default: "custom" },
  description: { type: String, default: "" },
  color: { type: String, default: "#059669" },
  icon: { type: String, default: "🎯" },
  startDate: String,
  endDate: String,
  dailyTargetMinutes: { type: Number, default: 120 },
  blocks: { type: [BlockSchema], default: [] },
  days: { type: [DaySchema], default: [] },
  milestones: { type: [MilestoneSchema], default: [] },
  topics: { type: [TopicSchema], default: [] },
  ielts: { type: mongoose.Schema.Types.Mixed, default: null },
  archived: { type: Boolean, default: false },
  removedBlocks: { type: [new mongoose.Schema({ id: String, at: Number }, { _id: false })], default: [] },
  unticked: { type: [new mongoose.Schema({ date: String, id: String, at: Number }, { _id: false })], default: [] },
}, { timestamps: true });

export default mongoose.models.Goal || mongoose.model("Goal", GoalSchema);
