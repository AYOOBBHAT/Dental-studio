# Dental Studio — Sanity Studio

CMS for the Dental Studio website. See the main README for the full setup.

```bash
npm install
echo "SANITY_STUDIO_PROJECT_ID=<your-project-id>" > .env
npm run seed     # import starter content (once)
npm run dev      # http://localhost:3333
npm run deploy   # publish to <studioHost>.sanity.studio
```
