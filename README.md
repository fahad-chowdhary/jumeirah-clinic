# Jumeirah American Clinic: landing page and lead workflow

Landing page for Jumeirah American Clinic (JAC), built from the Figma desktop design, with a responsive mobile version of my own design and an appointment form that will drive an automated email journey.

**Live demo:** https://jumeirah-clinic.vercel.app

## Status

| Part | State |
|---|---|
| Landing page, all nine Figma sections | Done |
| Interactions, motion, mobile and tablet layouts | Done |
| Appointment form: browser and server validation | Done |
| Saving leads, brochure email, reply webhook, 30-minute follow-up | **Next step, not connected yet.** `POST /api/leads` currently validates and replies; it does not store or email anything |
| Admin dashboard | Not started |

## Run it locally

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # production build
npm run lint
```

Copy `.env.example` to `.env.local` when the backend step lands. The landing page needs no environment variables.

## Technology choices

| Need | Choice | Why |
|---|---|---|
| Framework | Next.js 16 (App Router), TypeScript | Server rendering and static output for speed, image and font optimisation, and API routes in the same project, so one repository and one Vercel deployment |
| Styling | Tailwind CSS v4 with design tokens in `src/app/globals.css` | Colours, fonts and the type scale are defined once and every section uses them |
| Motion | Motion (`motion/react`) | Animates only `transform` and `opacity`; `MotionConfig reducedMotion="user"` respects the reduced-motion setting |
| Carousels | Embla Carousel | Touch swipe, trackpad scrolling and "can scroll" flags for the disabled end states |
| Menu, region dropdown, video modal | Radix UI primitives | Correct keyboard support, focus trapping, Escape and outside-click closing |
| Forms | React Hook Form + Zod | One schema (`src/lib/validation.ts`) validates in the browser and again on the server |

## Interactions

- **Header:** sticks to the top and becomes more compact on scroll. The menu button opens a navigation panel. The region selector opens a dropdown. Search looks through services, specialists, articles and locations, with full keyboard support.
- **Buttons:** every "Book an Appointment" button scrolls smoothly to the form. "View Details" on a service card also preselects that service in the form.
- **Carousels:** services and specialists swipe on touch screens, and their previous and next buttons are disabled at each end. On wide screens all three specialists fit, so their controls are hidden.
- **Video:** the modal closes with the close button, the Escape key or a click outside, and focus returns to the play button. The clip is a placeholder (see below).
- **How we care:** the three steps are clickable. The option chips scroll in two directions, pause on hover or focus, and can be selected. The date selector shows the next three weeks, with past days disabled.
- **Form:** inline error messages, a loading state, and clear success and failure messages. A hidden "honeypot" field catches spam bots.
- **Footer:** newsletter signup with validation and confirmation, a click-to-call phone number, and a "Download Brochure" link to a dummy PDF.
- **Motion:** hero entrance, scroll reveals with a stagger, count-up statistics, image zoom and arrow movement on hover, and a vertical photo slideshow beside the form. All motion stops when the visitor's system requests reduced motion.

## Mobile layout decisions

| Section | Phones (360–430 px) and tablets |
|---|---|
| Header | Logo and menu button; "Contact us" appears from 640 px. Region and search move into the menu panel |
| Hero | Full-height image with the text stacked at the bottom, a deeper gradient for contrast, and a full-width main button |
| Welcome | Heading and video first, then the four statistics in a 2 × 2 grid |
| Services, Specialists | Swipeable cards showing one card plus the edge of the next |
| How we care | Single column on phones, two columns on tablets |
| Insights | Featured article, then the two others stacked, each with its image above the title |
| Form | Single column, full-width fields. The photo slideshow is hidden below 1024 px to keep the form short and save data |
| Footer | Quick Links and Services side by side, Branches full width below |

Tap targets are at least 44 × 44 px. Form fields use 16 px text so iOS does not zoom in.

## Content and design refinements

Changes I made to the Figma content and styling, as the brief asks:

1. **Specialists heading.** Figma repeats "HOW WE CARE / Care that's centered around you". Replaced with **"OUR SPECIALISTS / Experienced doctors, dedicated to you"**.
2. **Articles heading.** Same placeholder. Replaced with **"HEALTH INSIGHTS / Expert advice for healthier living"**. Its intro paragraph, which repeated the Welcome text, was rewritten to describe the articles.
3. **Copyright line.** "Copyright 2025. Jumeriah American Clinic" is now "© 2026 Jumeirah American Clinic. All rights reserved." The spelling is corrected and the year updates automatically.
4. **Branch addresses.** The Figma Branches column mixes the two branches' address lines. Each branch now shows its own address: Al Wasl (Al Manara, Al Wasl Rd) and Dubai Healthcare City (Al Razi Building 64, Block F).
5. **Consistent labels.** "Fibroid" became "Fibroid Clinic", matching the footer. "Obstetrics and Gynecology" became "Obstetrics & Gynecology", matching the other specialist cards.
6. **Colour contrast (WCAG AA).** White text on the Figma sand `#BBA08B` measures 2.47:1. Buttons and sand-coloured text use a deeper sand, `#8F6F56` (4.6:1). The Figma blue `#527EA2` becomes `#4A7396` (5.0:1 with white). The original sand is still used for decorative surfaces. Both values are single tokens in `globals.css`.
7. **Headings font.** Figma uses Helvetica Neue, which cannot be bundled with the site under its licence. Headings use the system's Helvetica Neue where installed (macOS, iOS), then fall back to Helvetica or Arial. Manrope (body text) and Inter (buttons) are loaded with `next/font`.
8. **Type scale.** Eyebrow labels, headings, body text, buttons and form labels each have one step that scales smoothly from phone to desktop (classes `t-display`, `t-h2`, `t-h3`, `t-h4`, `t-eyebrow`, `t-body`, `t-small`, `t-label`, `btn`).
9. **Form fields.** Email address and a consent checkbox were added, as the brief requires.

## Placeholders and mocks

- **Video:** a CC0 sample clip hosted by MDN stands in for a clinic video.
- **Brochure:** `public/brochure.pdf` is a one-page dummy, generated by `scripts/make-brochure.mjs`.
- **Pages outside the brief** (articles, leadership, insurance, privacy policy): link to `/coming-soon`.
- **Social links:** point to each platform's home page.

## Accessibility

Semantic landmarks, a skip link, one `h1`, labels on every field, and errors announced and linked with `aria-describedby`. Visible focus rings throughout, alt text on meaningful images, and full keyboard support for the menu, dropdown, search, carousels and modal. Motion stops when the system requests reduced motion.
