import { defineField, defineType } from "sanity";

export const galleryItem = defineType({
  name: "galleryItem",
  title: "Gallery item",
  type: "document",
  fields: [
    defineField({ name: "title", type: "string", validation: (r) => r.required() }),
    defineField({ name: "caption", type: "string" }),
    defineField({ name: "media", title: "Image or video (Cloudinary)", type: "cloudinary.asset", validation: (r) => r.required() }),
    defineField({
      name: "size", type: "string", initialValue: "normal",
      options: { list: ["normal", "wide", "tall"], layout: "radio", direction: "horizontal" },
    }),
    defineField({ name: "order", type: "number", initialValue: 10 }),
  ],
  orderings: [{ title: "Order", name: "order", by: [{ field: "order", direction: "asc" }] }],
  preview: { select: { title: "title", subtitle: "caption" } },
});
