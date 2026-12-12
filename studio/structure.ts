import type { StructureResolver } from "sanity/structure";

export const singletonTypes = new Set(["siteSettings"]);

export const structure: StructureResolver = (S) =>
  S.list()
    .title("Content")
    .items([
      S.listItem()
        .title("Site settings")
        .id("siteSettings")
        .child(S.document().schemaType("siteSettings").documentId("siteSettings")),
      S.divider(),
      S.documentTypeListItem("service").title("Treatments"),
      S.documentTypeListItem("processStep").title("Process steps"),
      S.documentTypeListItem("testimonial").title("Testimonials"),
      S.documentTypeListItem("galleryItem").title("Gallery"),
    ]);
