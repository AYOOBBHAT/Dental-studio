import { defineField, defineType, defineArrayMember } from "sanity";

export const siteSettings = defineType({
  name: "siteSettings",
  title: "Site settings",
  type: "document",
  groups: [
    { name: "hero", title: "Hero", default: true },
    { name: "about", title: "About" },
    { name: "media", title: "Showreel" },
    { name: "contact", title: "Contact" },
    { name: "seo", title: "SEO" },
  ],
  fields: [
    defineField({ name: "studioName", title: "Studio name", type: "string", initialValue: "Dental Studio", group: "hero", validation: (r) => r.required() }),
    defineField({ name: "announcement", title: "Announcement pill", type: "string", initialValue: "Now accepting new patients", group: "hero" }),
    defineField({ name: "heroLine1", title: "Headline — line 1", type: "string", initialValue: "Smiles,", group: "hero" }),
    defineField({ name: "heroLine2", title: "Headline — line 2 (italic)", type: "string", initialValue: "sculpted", group: "hero" }),
    defineField({ name: "heroLine3", title: "Headline — line 3", type: "string", initialValue: "in 3D.", group: "hero" }),
    defineField({ name: "heroLead", title: "Intro paragraph", type: "text", rows: 3, group: "hero" }),
    defineField({ name: "marquee", title: "Marquee words", type: "array", of: [defineArrayMember({ type: "string" })], group: "hero" }),

    defineField({ name: "manifesto", title: "Manifesto", type: "text", rows: 4, group: "about" }),
    defineField({
      name: "stats", title: "Stats", type: "array", group: "about",
      validation: (r) => r.max(4),
      of: [defineArrayMember({
        type: "object", name: "stat",
        fields: [
          defineField({ name: "value", type: "number", validation: (r) => r.required() }),
          defineField({ name: "suffix", type: "string", description: "e.g. k+, %, yrs" }),
          defineField({ name: "label", type: "string" }),
        ],
        preview: { select: { v: "value", s: "suffix", l: "label" }, prepare: ({ v, s, l }) => ({ title: `${v}${s || ""}`, subtitle: l }) },
      })],
    }),

    defineField({ name: "showreelTitle", title: "Showreel title", type: "string", initialValue: "Step inside the studio", group: "media" }),
    defineField({ name: "showreelVideo", title: "Showreel video (Cloudinary)", type: "cloudinary.asset", group: "media", description: "Landscape video, 10–30 s, no sound needed. It autoplays muted and loops." }),
    defineField({ name: "showreelPoster", title: "Showreel poster image (Cloudinary)", type: "cloudinary.asset", group: "media", description: "Optional. Defaults to the first frame of the video." }),

    defineField({ name: "address", type: "text", rows: 2, group: "contact" }),
    defineField({ name: "hours", type: "text", rows: 2, group: "contact" }),
    defineField({ name: "phone", type: "string", group: "contact" }),
    defineField({ name: "email", type: "string", group: "contact" }),
    defineField({
      name: "socials", type: "array", group: "contact",
      of: [defineArrayMember({ type: "object", name: "social", fields: [
        defineField({ name: "label", type: "string" }),
        defineField({ name: "url", type: "url" }),
      ] })],
    }),

    defineField({ name: "seoTitle", title: "Page title", type: "string", group: "seo" }),
    defineField({ name: "seoDescription", title: "Meta description", type: "text", rows: 3, group: "seo" }),
  ],
  preview: { prepare: () => ({ title: "Site settings" }) },
});
