import { tenantModel } from "../../utils/model.js";

export const Pipeline = tenantModel(
  "Pipeline",
  {
    name: { type: String, required: true },
    isDefault: { type: Boolean, default: false },
    rotDays: { type: Number, default: 14 },
    stages: [{ name: { type: String, required: true }, probability: { type: Number, min: 0, max: 100, default: 0 }, kind: { type: String, enum: ["open", "won", "lost"], default: "open" } }],
    lostReasons: [String],
  },
  [{ fields: { name: 1 } }]
);
