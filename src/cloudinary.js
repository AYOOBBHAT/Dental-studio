/**
 * Build Cloudinary delivery URLs from a `cloudinary.asset` object stored in Sanity
 * (by sanity-plugin-cloudinary). The cloud name is read from the asset's own URL,
 * with VITE_CLOUDINARY_CLOUD_NAME as a fallback.
 */
const ENV_CLOUD = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;

function cloudName(asset) {
  const m = /res\.cloudinary\.com\/([^/]+)\//.exec(asset?.secure_url || asset?.url || "");
  return m ? m[1] : ENV_CLOUD;
}

export const isVideo = (asset) => asset?.resource_type === "video";

/** Image URL (or a video's poster frame) with automatic format + quality. */
export function cldImage(asset, { w = 1200, h, crop = "fill", gravity = "auto" } = {}) {
  const cloud = cloudName(asset);
  if (!cloud || !asset?.public_id) return "";
  const t = ["f_auto", "q_auto", `w_${w}`];
  if (h) t.push(`h_${h}`, `c_${crop}`, `g_${gravity}`);
  const kind = isVideo(asset) ? "video" : "image";
  const type = asset.type || "upload";
  const v = asset.version ? `v${asset.version}/` : "";
  const ext = isVideo(asset) ? ".jpg" : "";
  if (isVideo(asset)) t.unshift("so_0");
  return `https://res.cloudinary.com/${cloud}/${kind}/${type}/${t.join(",")}/${v}${asset.public_id}${ext}`;
}

/** Adaptive video URL (best codec/format per browser, compressed). */
export function cldVideo(asset, { w = 1600 } = {}) {
  const cloud = cloudName(asset);
  if (!cloud || !asset?.public_id) return "";
  const type = asset.type || "upload";
  const v = asset.version ? `v${asset.version}/` : "";
  return `https://res.cloudinary.com/${cloud}/video/${type}/f_auto:video,q_auto,w_${w}/${v}${asset.public_id}`;
}

/** Responsive srcset for images. */
export function cldSrcset(asset, widths = [480, 800, 1200, 1600], opts = {}) {
  return widths
    .map((w) => `${cldImage(asset, { ...opts, w, h: opts.h ? Math.round((opts.h / opts.w) * w) : undefined })} ${w}w`)
    .join(", ");
}

/** Returns an element (<img> or muted looping <video>) for any Cloudinary asset. */
export function cldMedia(asset, { w = 1200, h, alt = "", className = "", sizes = "(max-width: 860px) 90vw, 40vw" } = {}) {
  if (!asset?.public_id) return null;
  if (isVideo(asset)) {
    const v = document.createElement("video");
    v.muted = true;
    v.loop = true;
    v.playsInline = true;
    v.preload = "metadata";
    v.setAttribute("muted", "");
    v.poster = cldImage(asset, { w, h });
    v.src = cldVideo(asset, { w });
    if (className) v.className = className;
    v.setAttribute("aria-hidden", "true");
    return v;
  }
  const img = document.createElement("img");
  img.src = cldImage(asset, { w, h });
  img.srcset = cldSrcset(asset, [Math.round(w / 2), w, Math.round(w * 1.5)], { w, h });
  img.sizes = sizes;
  img.alt = alt;
  img.loading = "lazy";
  img.decoding = "async";
  if (className) img.className = className;
  return img;
}
