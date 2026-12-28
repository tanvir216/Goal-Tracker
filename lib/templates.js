export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
const b = (title, minutes) => ({ id: uid() + title.length, title, minutes });

export const GRAMMAR_TOPICS = ["Sentence Structure","Subject–Verb Agreement","Verb Tense","Article","Preposition","Conditional","Relative Clause","Complex Sentence","Punctuation"];
export const VOCAB_TOPICS = ["Education","Work","Technology","Environment","Health","Society"];
export const ROADMAP = [
  { month: "Dec 2026 – Jan 2027", bn: "ভিত্তি তৈরি ও Baseline", en: "Foundation & baseline", detail: "Baseline test, weakest two skills, core grammar, topic vocabulary, four module formats." },
  { month: "Feb 2027", bn: "Listening ও Reading দক্ষতা", en: "Listening & Reading skills", detail: "Question types, timed practice, paraphrase, distractors, error log." },
  { month: "Mar 2027", bn: "Writing উন্নয়ন", en: "Writing development", detail: "Task 1 and Task 2 types, planning, feedback, rewrite." },
  { month: "Apr 2027", bn: "Speaking ও সমন্বিত অনুশীলন", en: "Speaking & integrated practice", detail: "Part 1/2/3 recordings, live mock interviews, full mock." },
  { month: "May 2027", bn: "পরীক্ষার মানের Mock", en: "Exam-level mocks", detail: "Timed full mocks, careful review, consistent scores." },
  { month: "Jun 2027", bn: "শেষ Review ও মূল পরীক্ষা", en: "Final review & exam", detail: "Light practice, error log review, sleep, exam in first half of June." },
];

export const TOPIC_SEEDS = {
  ielts: GRAMMAR_TOPICS,
  university: ["Subject 1", "Subject 2", "Subject 3", "Revision", "Previous questions"],
  skill: ["Basics", "Core concepts", "Practice projects", "Advanced topics", "Portfolio"],
  language: ["Listening", "Speaking", "Vocabulary", "Grammar", "Reading"],
  fitness: ["Strength", "Cardio", "Flexibility", "Nutrition", "Sleep"],
  job: ["CV", "Applications", "Interview practice", "Skill practice"],
  custom: [],
};
export const seedTopics = (category) => (TOPIC_SEEDS[category] || []).map((title) => ({ id: uid(), title, done: false }));

export function emptyIelts() {
  return {
    target: { listening: 8.5, reading: 8.5, writing: 7.0, speaking: 7.5, overall: 8.0 },
    scores: [],
    grammar: Object.fromEntries(GRAMMAR_TOPICS.map((t) => [t, 0])),
    vocab: [],
    errors: [],
  };
}

export const TEMPLATES = [
  { key: "ielts", icon: "🎓", color: "#DDF491", titleBn: "IELTS Band 8.0", titleEn: "IELTS Band 8.0",
    descBn: "প্রতিদিন ৪ ঘণ্টা, সপ্তাহে ৬ দিন। লক্ষ্য L8.5 R8.5 W7.0 S7.5",
    descEn: "4 hours a day, 6 days a week. Target L8.5 R8.5 W7.0 S7.5",
    blocks: () => [b("Grammar",35),b("Vocabulary",25),b("Listening",45),b("Reading",45),b("Writing",55),b("Speaking + Review",35)],
    milestones: () => [
      { id: uid(), title: "Baseline Test (28–30 Dec 2026)", date: "2026-12-30", done: false },
      { id: uid(), title: "Foundation month retest", date: "2027-01-31", done: false },
      { id: uid(), title: "Full mock test", date: "2027-04-30", done: false },
      { id: uid(), title: "IELTS exam (late May / early Jun 2027)", date: "2027-06-10", done: false },
    ] },
  { key: "university", icon: "🏫", color: "#2563eb", titleBn: "University Academic Exam", titleEn: "University Academic Exam",
    descBn: "সাবজেক্ট ধরে ধরে প্রতিদিন পড়া ও Revision", descEn: "Subject-by-subject daily study and revision",
    blocks: () => [b("Subject 1",60),b("Subject 2",60),b("Revision",45),b("Previous questions",45)],
    milestones: () => [{ id: uid(), title: "Syllabus complete", date: "", done: false }, { id: uid(), title: "Model test", date: "", done: false }] },
  { key: "skill", icon: "💻", color: "#DDF491", titleBn: "নতুন Skill শেখা", titleEn: "Learn a New Skill",
    descBn: "শেখা, অনুশীলন আর প্রজেক্ট", descEn: "Learn, practice and build a project",
    blocks: () => [b("Learn",45),b("Practice",45),b("Project",60)],
    milestones: () => [{ id: uid(), title: "First project done", date: "", done: false }] },
  { key: "language", icon: "🗣️", color: "#db2777", titleBn: "ভাষা শেখা", titleEn: "Learn a Language",
    descBn: "শোনা, বলা, শব্দ আর Grammar", descEn: "Listening, speaking, vocabulary and grammar",
    blocks: () => [b("Listening",30),b("Speaking",30),b("Vocabulary",20),b("Grammar",25)],
    milestones: () => [{ id: uid(), title: "10 minute conversation", date: "", done: false }] },
  { key: "fitness", icon: "🏃", color: "#0B362A", titleBn: "Fitness", titleEn: "Fitness",
    descBn: "ব্যায়াম, খাবার আর ঘুম", descEn: "Exercise, food and sleep",
    blocks: () => [b("Workout",45),b("Walk / Cardio",30),b("Healthy meals",15)],
    milestones: () => [{ id: uid(), title: "30 day streak", date: "", done: false }] },
  { key: "job", icon: "💼", color: "#0B362A", titleBn: "চাকরির প্রস্তুতি", titleEn: "Job Preparation",
    descBn: "CV, আবেদন, Interview অনুশীলন", descEn: "CV, applications and interview practice",
    blocks: () => [b("Apply to jobs",45),b("Interview practice",45),b("Skill practice",60)],
    milestones: () => [{ id: uid(), title: "CV updated", date: "", done: false }, { id: uid(), title: "First interview", date: "", done: false }] },
  { key: "custom", icon: "🎯", color: "#DDF491", titleBn: "নিজের মতো Goal", titleEn: "Custom Goal",
    descBn: "নিজের কাজ নিজে সাজান", descEn: "Design your own daily blocks",
    blocks: () => [b("Main task",60),b("Review",20)],
    milestones: () => [] },
];
