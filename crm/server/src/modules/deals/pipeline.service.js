import { Pipeline } from "./pipeline.model.js";
import { Deal } from "./deal.model.js";
import { recordAudit } from "../audit/audit.service.js";
import { BadRequestError, ConflictError, NotFoundError } from "../../utils/errors.js";

export const DEFAULT_STAGES = [
  { name: "New lead", probability: 10, kind: "open" },
  { name: "Qualified", probability: 30, kind: "open" },
  { name: "Proposal", probability: 60, kind: "open" },
  { name: "Negotiation", probability: 80, kind: "open" },
  { name: "Won", probability: 100, kind: "won" },
  { name: "Lost", probability: 0, kind: "lost" },
];
export const DEFAULT_LOST_REASONS = ["Price", "Went with competitor", "No budget", "No response", "Bad timing"];

/** Creates the starter sales pipeline for the current tenant (call inside tenant context). */
export const createDefaultPipeline = () =>
  Pipeline.create({ name: "Sales", isDefault: true, stages: DEFAULT_STAGES, lostReasons: DEFAULT_LOST_REASONS });

export const listPipelines = () => Pipeline.find().sort({ isDefault: -1, createdAt: 1 }).lean();

export async function getPipeline(id) {
  const p = await Pipeline.findById(id).lean();
  if (!p) throw new NotFoundError("Pipeline not found");
  return p;
}
export async function defaultPipeline() {
  return (await Pipeline.findOne({ isDefault: true }).lean()) ?? (await Pipeline.findOne().sort({ createdAt: 1 }).lean());
}
export const findStage = (pipeline, stageId) => pipeline.stages.find((s) => String(s._id) === String(stageId));

function assertStages(stages) {
  if (!stages.some((s) => s.kind === "open")) throw new BadRequestError("A pipeline needs at least one open stage");
  if (stages.filter((s) => s.kind === "won").length > 1 || stages.filter((s) => s.kind === "lost").length > 1) throw new BadRequestError("Only one won and one lost stage are allowed");
}

export async function createPipeline(input, ctx) {
  assertStages(input.stages);
  if (input.isDefault) await Pipeline.updateMany({}, { $set: { isDefault: false } });
  const p = await Pipeline.create({ ...input, isDefault: input.isDefault || !(await Pipeline.exists({})) });
  await recordAudit({ actor: ctx.actor, entity: "pipelines", entityId: p._id, action: "create", after: p, requestId: ctx.requestId });
  return p.toObject();
}

/** Replaces stages. A stage that still holds deals cannot be removed. */
export async function updatePipeline(id, input, ctx) {
  const before = await getPipeline(id);
  if (input.stages) {
    assertStages(input.stages);
    const keep = new Set(input.stages.filter((s) => s._id).map((s) => String(s._id)));
    const removed = before.stages.filter((s) => !keep.has(String(s._id)));
    for (const s of removed) if (await Deal.exists({ pipelineId: id, stageId: s._id })) throw new ConflictError(`Stage "${s.name}" still has deals. Move them first.`);
  }
  if (input.isDefault) await Pipeline.updateMany({ _id: { $ne: id } }, { $set: { isDefault: false } });
  const after = await Pipeline.findOneAndUpdate({ _id: id }, { $set: input }, { returnDocument: "after", runValidators: true }).lean();
  await recordAudit({ actor: ctx.actor, entity: "pipelines", entityId: id, action: "update", before, after, requestId: ctx.requestId });
  return after;
}

export async function deletePipeline(id, ctx) {
  const before = await getPipeline(id);
  if (await Deal.exists({ pipelineId: id })) throw new ConflictError("Pipeline still has deals");
  if (before.isDefault) throw new ConflictError("The default pipeline cannot be deleted");
  await Pipeline.deleteOne({ _id: id });
  await recordAudit({ actor: ctx.actor, entity: "pipelines", entityId: id, action: "delete", before, requestId: ctx.requestId });
}
