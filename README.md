# Dental Studio — Creative 3D Website

An immersive, animation-driven website for a modern dental studio.

## Highlights
- **Real-time 3D tooth** (Three.js), built procedurally from code, with pearlescent enamel, an orbiting halo and floating glass bubbles
- **Scroll choreography**: the tooth travels through every section, spins, gets **3D-scanned** (wireframe sweep), tinted, **exploded** and made to glow, in step with the "Process" section
- Smooth scrolling (Lenis) and GSAP ScrollTrigger animations
- Animated loader, split-text hero reveal, word-by-word manifesto reveal and animated counters
- Pinned **horizontal treatment gallery** with 3D-tilt glass cards
- Custom blend-mode cursor with labels, magnetic buttons, film grain, a marquee and giant outline type
- Animated booking form with floating labels and selectable chips
- Responsive layout that respects `prefers-reduced-motion`

## Run locally
```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production build in dist/
```

## Customize
- Text and contact details: `index.html` (the address, phone and email are placeholders)
- Colors and fonts: CSS variables at the top of `src/style.css`
- 3D tooth, lights and bubbles: `src/scene.js`
- Scroll poses for the tooth (`POSES`) and all animations: `src/main.js`
