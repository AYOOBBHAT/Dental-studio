# Dental Studio — Creative 3D Website

An immersive, animation-driven website for a modern dental studio.

- **Frontend:** Vite + Three.js + GSAP + Lenis, deployed on **Cloudflare** (Workers static assets)
- **Content:** **Sanity** CMS (`/studio`), so editors change text, treatments, steps, testimonials and gallery without code
- **Media:** **Cloudinary** images and videos, picked inside Sanity and delivered with automatic format and quality (`f_auto,q_auto`)

```
dental-studio/
├── index.html          # page markup + built-in fallback content
├── src/
│   ├── main.js         # animations, scroll choreography, interactions
│   ├── scene.js        # 3D tooth scene (Three.js)
│   ├── cms.js          # loads published content from Sanity and renders it
│   ├── cloudinary.js   # Cloudinary URL helpers (images, videos, posters, srcset)
│   └── style.css
├── public/_headers     # Cloudflare caching / security headers
├── wrangler.jsonc      # Cloudflare deploy config
└── studio/             # Sanity Studio (CMS) with the Cloudinary plugin
    ├── schemaTypes/    # siteSettings, service, processStep, testimonial, galleryItem
    └── seed.ndjson     # starter content to import
```

## How it fits together

```
Editor ──► Sanity Studio ──(picks media)──► Cloudinary Media Library
                │
                ▼ publish
        Sanity Content Lake  ◄──(GROQ over CDN at page load)──  Website on Cloudflare
                                                                    │
                                    images & videos ◄── res.cloudinary.com (f_auto, q_auto)
```

The site fetches published content from Sanity's CDN when the page loads, so **publishing in Sanity updates the live site within seconds, with no rebuild or redeploy**. If Sanity isn't configured or can't be reached, the site shows the built-in content from `index.html`.

---

## 1. Sanity (CMS)

1. Create a free project at https://www.sanity.io/manage and note its **Project ID**. Use the dataset name `production` and keep it **public** (the default), since the website reads published content without a token.
2. Set up and run the Studio:
   ```bash
   cd studio
   npm install
   echo "SANITY_STUDIO_PROJECT_ID=<your-project-id>" > .env
   npx sanity login
   npm run seed        # imports the starter content (optional, run once)
   npm run dev         # Studio at http://localhost:3333
   ```
3. Publish the Studio online, so the clinic team can edit from anywhere:
   ```bash
   npm run deploy      # → https://dental-studio.sanity.studio (set SANITY_STUDIO_HOST to change)
   ```
4. **Allow the website to read content (CORS).** In sanity.io/manage → your project → **API → CORS origins**, add:
   - `http://localhost:5173` (local dev)
   - your Cloudflare URL, e.g. `https://dental-studio.<account>.workers.dev`
   - your custom domain, e.g. `https://yourclinic.com`

   Leave **"Allow credentials" off**.

### What editors can manage
| In the Studio | On the site |
|---|---|
| **Site settings:** name, headline, intro, marquee, manifesto, stats, showreel video, contact, socials, SEO | Hero, about, showreel, footer |
| **Treatments:** title, text, icon, card colour, hover image or video | Horizontal treatment cards |
| **Process steps** | "From scan to smile" (the first four steps drive the 3D tooth) |
| **Testimonials:** quote, name, treatment, photo | Stories (the section hides itself if there are none) |
| **Gallery:** image or video, caption, size (normal, wide, tall) | Gallery grid (hidden until you add items) |

## 2. Cloudinary (images and videos)

1. Create an account at https://cloudinary.com and upload your photos and videos to the Media Library.
2. In the Sanity Studio, click any Cloudinary field (for example *Site settings → Showreel → Showreel video*). The first time, it asks for your **Cloud name** and **API key**, both shown on the Cloudinary dashboard. Never enter the API *secret*. These are stored in your Sanity project, not in this repo.
3. Pick an asset and publish. The site then builds optimized URLs automatically:
   - Images: `f_auto,q_auto` plus responsive `srcset`, with face-aware crops for testimonial photos
   - Videos: `f_auto:video,q_auto` (best codec per browser), with a poster frame from the first frame
   - Videos play only while on screen (gallery and showreel) or on hover (treatment cards), muted and looping

Tips: keep showreel videos to 10–30 s at 1080p (no audio needed), and use portrait images for "tall" gallery items.

## 3. Cloudflare (hosting)

### Option A: connect GitHub (recommended, auto-deploys on every push)
1. Cloudflare dashboard → **Workers & Pages → Create → Import a repository** → choose this repo.
2. Build settings:
   - Build command: `npm run build`
   - Deploy command: `npx wrangler deploy`
3. **Settings → Build → Variables:** add `VITE_SANITY_PROJECT_ID` = your project ID and `VITE_SANITY_DATASET` = `production`.
4. Deploy. Add your domain under **Settings → Domains & Routes**, and remember to add it to Sanity's CORS origins.

### Option B: deploy from your computer
```bash
cp .env.example .env      # fill in VITE_SANITY_PROJECT_ID
npm install
npx wrangler login
npm run deploy            # vite build + wrangler deploy
```

## Local development
```bash
npm install
cp .env.example .env      # optional: add your Sanity project ID
npm run dev               # site at http://localhost:5173
npm run studio            # CMS at http://localhost:3333
```

## Environment variables (website)
| Name | Required | Notes |
|---|---|---|
| `VITE_SANITY_PROJECT_ID` | for CMS | Without it, the built-in content is shown |
| `VITE_SANITY_DATASET` | no | Defaults to `production` |
| `VITE_CLOUDINARY_CLOUD_NAME` | no | Normally read from each asset's URL |

None of these are secrets. They are visible in the browser by design.

## Customize the design
- Colors and fonts: CSS variables at the top of `src/style.css`
- 3D tooth, lights and bubbles: `src/scene.js`
- Tooth positions per section (`POSES`) and all animations: `src/main.js`

> **Before launch:** the built-in fallback testimonials and stats in `index.html`, and the stats in `studio/seed.ndjson`, are samples. Replace them with real figures and reviews in Sanity.
