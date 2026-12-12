import { defineField, defineType } from "sanity";

export const testimonial = defineType({
  name: "testimonial",
  title: "Testimonial",
  type: "document",
  fields: [
    defineField({ name: "name", type: "string", validation: (r) => r.required() }),
    defineField({ name: "treatment", type: "string" }),
    defineField({ name: "quote", type: "text", rows: 4, validation: (r) => r.required().max(220) }),
    defineField({ name: "photo", title: "Photo (Cloudinary)", type: "cloudinary.asset" }),
    defineField({ name: "order", type: "number", initialValue: 10 }),
  ],
  orderings: [{ title: "Order", name: "order", by: [{ field: "order", direction: "asc" }] }],
  preview: { select: { title: "name", subtitle: "treatment" } },
});
