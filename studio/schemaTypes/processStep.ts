import { defineField, defineType } from "sanity";

export const processStep = defineType({
  name: "processStep",
  title: "Process step",
  type: "document",
  description: "The first four steps drive the 3D tooth: scan → design → craft → glow.",
  fields: [
    defineField({ name: "title", type: "string", validation: (r) => r.required() }),
    defineField({ name: "description", type: "text", rows: 3 }),
    defineField({ name: "order", type: "number", initialValue: 10 }),
  ],
  orderings: [{ title: "Order", name: "order", by: [{ field: "order", direction: "asc" }] }],
  preview: { select: { title: "title", subtitle: "description" } },
});
