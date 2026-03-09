import mongoose from "mongoose";

const footerLinkSchema = new mongoose.Schema(
  {
    id: { type: Number, required: true },
    label: { type: String, required: true, trim: true },
    path: { type: String, required: true, trim: true },
  },
  { _id: false },
);

const footerSectionSchema = new mongoose.Schema(
  {
    id: { type: Number, unique: true, index: true },
    title: { type: String, required: true, trim: true, unique: true },
    links: { type: [footerLinkSchema], default: [] },
  },
  { timestamps: true, versionKey: false },
);

const FooterSectionModel =
  mongoose.models.FooterSection || mongoose.model("FooterSection", footerSectionSchema);

const DEFAULT_FOOTER_SECTIONS = [
  {
    id: 1,
    title: "Company",
    links: [
      { id: 1, label: "About Us", path: "/about" },
      { id: 2, label: "Our Team", path: "/team" },
      { id: 3, label: "Careers", path: "/careers" },
      { id: 4, label: "Contact", path: "/contact" },
    ],
  },
  {
    id: 2,
    title: "Exam Categories",
    links: [
      { id: 1, label: "JEE MAINS", path: "/jee-mains" },
      { id: 2, label: "NEET", path: "/neet" },
      { id: 3, label: "UPSC", path: "/upsc" },
      { id: 4, label: "Gov. Jobs", path: "/govt-jobs" },
    ],
  },
  {
    id: 3,
    title: "Support",
    links: [
      { id: 1, label: "Help Center", path: "/help" },
      { id: 2, label: "Privacy Policy", path: "/privacy" },
      { id: 3, label: "Terms of Service", path: "/terms" },
      { id: 4, label: "FAQs", path: "/faqs" },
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

async function getNextSectionId() {
  const last = await FooterSectionModel.findOne().sort({ id: -1 }).lean();
  return last?.id ? last.id + 1 : 1;
}

async function getNextLinkId(sectionId) {
  const section = await FooterSectionModel.findOne({ id: sectionId }).lean();
  if (!section || !Array.isArray(section.links) || section.links.length === 0) {
    return 1;
  }

  const maxId = Math.max(...section.links.map((item) => item.id));
  return maxId + 1;
}

export async function initFooterCollection() {
  const count = await FooterSectionModel.countDocuments();
  if (count > 0) {
    return;
  }

  await FooterSectionModel.insertMany(DEFAULT_FOOTER_SECTIONS, { ordered: true });
}

export async function listFooterSections() {
  const items = await FooterSectionModel.find().sort({ id: 1 }).lean();
  return items.map(mapDoc);
}

export async function findFooterSectionById(id) {
  const item = await FooterSectionModel.findOne({ id }).lean();
  return mapDoc(item);
}

export async function createFooterSection(payload) {
  const created = await FooterSectionModel.create({
    id: await getNextSectionId(),
    title: payload.title,
    links: [],
  });

  return mapDoc(created);
}

export async function updateFooterSection(id, payload) {
  const updated = await FooterSectionModel.findOneAndUpdate(
    { id },
    {
      ...(payload.title !== undefined ? { title: payload.title } : {}),
    },
    { new: true },
  ).lean();

  return mapDoc(updated);
}

export async function removeFooterSection(id) {
  const deleted = await FooterSectionModel.findOneAndDelete({ id }).lean();
  return Boolean(deleted);
}

export async function createFooterLink(sectionId, payload) {
  const link = {
    id: await getNextLinkId(sectionId),
    label: payload.label,
    path: payload.path,
  };

  const updated = await FooterSectionModel.findOneAndUpdate(
    { id: sectionId },
    { $push: { links: link } },
    { new: true },
  ).lean();

  if (!updated) {
    return null;
  }

  return link;
}

export async function updateFooterLink(sectionId, linkId, payload) {
  const updates = {
    ...(payload.label !== undefined ? { "links.$.label": payload.label } : {}),
    ...(payload.path !== undefined ? { "links.$.path": payload.path } : {}),
  };

  const updated = await FooterSectionModel.findOneAndUpdate(
    { id: sectionId, "links.id": linkId },
    { $set: updates },
    { new: true },
  ).lean();

  if (!updated) {
    return null;
  }

  const link = updated.links.find((item) => item.id === linkId);
  return link || null;
}

export async function removeFooterLink(sectionId, linkId) {
  const updated = await FooterSectionModel.findOneAndUpdate(
    { id: sectionId, "links.id": linkId },
    { $pull: { links: { id: linkId } } },
    { new: true },
  ).lean();

  return Boolean(updated);
}
