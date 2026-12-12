import { defineField, defineType } from "sanity";

export const service = defineType({
  name: "service",
  title: "Treatment",
  type: "document",
  fields: [
    defineField({ name: "title", type: "string", validation: (r) => r.required() }),
    defineField({ name: "description", type: "text", rows: 3, validation: (r) => r.max(160) }),
    defineField({
      name: "icon", type: "string", initialValue: "tooth",
      options: { list: ["tooth", "aligner", "sparkle", "implant", "veneer", "kid"], layout: "radio", direction: "horizontal" },
    }),
    defineField({
      name: "color", title: "Card colour", type: "string", initialValue: "glass",
      options: { list: [
        { title: "Glass", value: "glass" }, { title: "Mint", value: "mint" },
        { title: "Lilac", value: "lilac" }, { title: "Dark", value: "dark" },
      ], layout: "radio", direction: "horizontal" },
    }),
    defineField({ name: "media", title: "Hover image or video (Cloudinary)", type: "cloudinary.asset", description: "Revealed when a visitor hovers over the card." }),
    defineField({ name: "order", type: "number", initialValue: 10 }),
  ],
  orderings: [{ title: "Order", name: "order", by: [{ field: "order", direction: "asc" }] }],
  preview: { select: { title: "title", subtitle: "description" } },
});
