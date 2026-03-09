import mongoose from "mongoose";

const subpageSchema = new mongoose.Schema(
  {
    id: { type: Number, required: true },
    label: { type: String, required: true, trim: true },
    path: { type: String, required: true, trim: true },
  },
  { _id: false },
);

const navigationSchema = new mongoose.Schema(
  {
    id: { type: Number, unique: true, index: true },
    label: { type: String, required: true, trim: true },
    path: { type: String, required: true, trim: true, unique: true },
    icon: { type: String, default: "" },
    subpages: { type: [subpageSchema], default: [] },
  },
  { timestamps: true, versionKey: false },
);

const NavigationModel =
  mongoose.models.Navigation || mongoose.model("Navigation", navigationSchema);

const DEFAULT_NAVIGATION = [
  {
    id: 1,
    label: "JEE MAINS",
    path: "/jee-mains",
    icon: "",
    subpages: [
      { id: 1, label: "JEE 2026", path: "/jee-mains/2026" },
      { id: 2, label: "JEE 2025", path: "/jee-mains/2025" },
      { id: 3, label: "JEE 2024", path: "/jee-mains/2024" },
    ],
  },
  {
    id: 2,
    label: "NEET",
    path: "/neet",
    icon: "",
    subpages: [
      { id: 1, label: "NEET 2026", path: "/neet/2026" },
      { id: 2, label: "NEET 2025", path: "/neet/2025" },
      { id: 3, label: "NEET 2024", path: "/neet/2024" },
      { id: 4, label: "NEET 2023", path: "/neet/2023" },
    ],
  },
  { id: 3, label: "UPSC", path: "/upsc", icon: "", subpages: [] },
  { id: 4, label: "GOV. JOB EXAM", path: "/govt-jobs", icon: "", subpages: [] },
  { id: 5, label: "BOARD'S", path: "/boards", icon: "", subpages: [] },
  {
    id: 6,
    label: "ALL EXAM",
    path: "/all-exams",
    icon: "",
    subpages: [
      { id: 1, label: "Engineering Exams", path: "/all-exams/engineering" },
      { id: 2, label: "Medical Exams", path: "/all-exams/medical" },
      { id: 3, label: "Banking Exams", path: "/all-exams/banking" },
      { id: 4, label: "SSC Exams", path: "/all-exams/ssc" },
      { id: 5, label: "Railway Exams", path: "/all-exams/railway" },
      { id: 6, label: "Defence Exams", path: "/all-exams/defence" },
    ],
  },
  {
    id: 7,
    label: "TOPPER OF THE YEAR",
    path: "/toppers",
    icon: "",
    subpages: [
      { id: 1, label: "JEE Toppers", path: "/toppers/jee" },
      { id: 2, label: "NEET Toppers", path: "/toppers/neet" },
      { id: 3, label: "UPSC Toppers", path: "/toppers/upsc" },
      { id: 4, label: "Board Toppers", path: "/toppers/board" },
    ],
  },
  {
    id: 8,
    label: "EDU TOOL",
    path: "/edu-tools",
    icon: "",
    subpages: [
      { id: 1, label: "Exam Calendar", path: "/edu-tools/calendar" },
      { id: 2, label: "Mock Tests", path: "/edu-tools/mock-tests" },
      { id: 3, label: "Study Materials", path: "/edu-tools/study-materials" },
      { id: 4, label: "Previous Papers", path: "/edu-tools/previous-papers" },
      { id: 5, label: "Syllabus", path: "/edu-tools/syllabus" },
    ],
  },
  {
    id: 9,
    label: "SCHOLARSHIP",
    path: "/scholarship",
    icon: "",
    subpages: [
      { id: 1, label: "National Scholarships", path: "/scholarship/national" },
      { id: 2, label: "State Scholarships", path: "/scholarship/state" },
      { id: 3, label: "Merit Scholarships", path: "/scholarship/merit" },
      { id: 4, label: "Minority Scholarships", path: "/scholarship/minority" },
      { id: 5, label: "International Scholarships", path: "/scholarship/international" },
    ],
  },
  {
    id: 10,
    label: "SCHOOL",
    path: "/school",
    icon: "",
    subpages: [
      { id: 1, label: "Admissions", path: "/school/admissions" },
      { id: 2, label: "Top Schools", path: "/school/top-schools" },
      { id: 3, label: "School News", path: "/school/news" },
      { id: 4, label: "Parent Guide", path: "/school/parent-guide" },
    ],
  },
  {
    id: 11,
    label: "COLLEGE",
    path: "/college",
    icon: "",
    subpages: [
      { id: 1, label: "Engineering Colleges", path: "/college/engineering" },
      { id: 2, label: "Medical Colleges", path: "/college/medical" },
      { id: 3, label: "Arts & Science", path: "/college/arts-science" },
      { id: 4, label: "Management Colleges", path: "/college/management" },
      { id: 5, label: "Top Colleges", path: "/college/top-colleges" },
      { id: 6, label: "College Rankings", path: "/college/rankings" },
    ],
  },
];

function mapDoc(doc) {
  if (!doc) {
    return null;
  }

  const item = typeof doc.toObject === "function" ? doc.toObject() : doc;
  const { _id, ...rest } = item;
  return rest;
}

async function getNextNavId() {
  const last = await NavigationModel.findOne().sort({ id: -1 }).lean();
  return last?.id ? last.id + 1 : 1;
}

async function getNextSubpageId(navId) {
  const item = await NavigationModel.findOne({ id: navId }).lean();
  if (!item || !Array.isArray(item.subpages) || item.subpages.length === 0) {
    return 1;
  }

  const maxId = Math.max(...item.subpages.map((subpage) => subpage.id));
  return maxId + 1;
}

export async function initNavigationCollection() {
  const count = await NavigationModel.countDocuments();
  if (count > 0) {
    return;
  }

  await NavigationModel.insertMany(DEFAULT_NAVIGATION, { ordered: true });
}

export async function listNavigation() {
  const items = await NavigationModel.find().sort({ id: 1 }).lean();
  return items.map(mapDoc);
}

export async function findNavigationById(id) {
  const item = await NavigationModel.findOne({ id }).lean();
  return mapDoc(item);
}

export async function createNavigationItem(payload) {
  const item = await NavigationModel.create({
    id: await getNextNavId(),
    label: payload.label,
    path: payload.path,
    icon: payload.icon || "",
    subpages: [],
  });

  return mapDoc(item);
}

export async function updateNavigationItem(id, payload) {
  const updated = await NavigationModel.findOneAndUpdate(
    { id },
    {
      ...(payload.label !== undefined ? { label: payload.label } : {}),
      ...(payload.path !== undefined ? { path: payload.path } : {}),
      ...(payload.icon !== undefined ? { icon: payload.icon } : {}),
    },
    { new: true },
  ).lean();

  return mapDoc(updated);
}

export async function removeNavigationItem(id) {
  const deleted = await NavigationModel.findOneAndDelete({ id }).lean();
  return Boolean(deleted);
}

export async function createSubpage(navId, payload) {
  const subpage = {
    id: await getNextSubpageId(navId),
    label: payload.label,
    path: payload.path,
  };

  const updated = await NavigationModel.findOneAndUpdate(
    { id: navId },
    { $push: { subpages: subpage } },
    { new: true },
  ).lean();

  if (!updated) {
    return null;
  }

  return subpage;
}

export async function updateSubpage(navId, subpageId, payload) {
  const updatePayload = {
    ...(payload.label !== undefined ? { "subpages.$.label": payload.label } : {}),
    ...(payload.path !== undefined ? { "subpages.$.path": payload.path } : {}),
  };

  const updated = await NavigationModel.findOneAndUpdate(
    { id: navId, "subpages.id": subpageId },
    { $set: updatePayload },
    { new: true },
  ).lean();

  if (!updated) {
    return null;
  }

  const subpage = updated.subpages.find((entry) => entry.id === subpageId);
  return subpage || null;
}

export async function removeSubpage(navId, subpageId) {
  const updated = await NavigationModel.findOneAndUpdate(
    { id: navId, "subpages.id": subpageId },
    { $pull: { subpages: { id: subpageId } } },
    { new: true },
  ).lean();

  return Boolean(updated);
}
