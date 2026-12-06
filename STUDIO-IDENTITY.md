# GreenKappa Labs — Studio identity 2.0
Date: 2026-12-04 · Phase 1 foundation

## Direction
An independent creative-technology studio, not an AI startup or a uniform product brand.
Strange ideas. Serious systems. Editorial typography, geometric technical references,
restrained motion, disciplined grids, and room for product artwork to express its own identity.

## Visual tokens
The implemented tokens live in `studio-identity.css`.

| Role | Token |
| --- | --- |
| Dark canvas | Obsidian #0B1713 |
| Primary dark surface | Forest #173C2E |
| Primary accent / dark-mode CTA | Verdigris #80C8A2 |
| Secondary accent / emphasis | Brass #DAB87D |
| Dark-mode foreground | Ivory #EDF1E9 |
| Light editorial canvas | Paper #F6F5EF |
| Light-mode foreground | Ink #14271E |

Use the existing studio mark, not a new logo or a product logo.
Use Inter where available, system sans fallback, and system monospace for indices
and technical annotations. Use clear type hierarchy, 12px editorial surface radii,
7px action radii, thin borders, and restrained elevation. Avoid generic glowing
gradients and decorative motion. Use brass for secondary emphasis, not all actions.

## Component boundaries
- `gkl-studio-identity`: shared marketing header and navigation.
- `gkl-studio-home`: light editorial content sections beneath the dark masthead.
- `gkl-studio-masthead`: studio introduction, division navigation, existing 12-slide gallery.
- `gkl-studio-editorial`: Work, Media, Lab Notes.
- Games, Tools and Worlds landing pages opt into the header only.
- Product artwork, game applications, private studio interfaces and existing product-specific
  design systems are not overridden. Preserve the original source styles for rollback.
- Use semantic landmarks, visible keyboard focus, 44px navigation targets and reduced-motion
  handling. These are implementation goals; browser acceptance is required.

## Release gate
Verify the production homepage and all seven opted-in pages; test 320, 390, 768,
1024 and 1440px viewport widths, navigation, carousel controls, keyboard focus,
contrast and absence of horizontal overflow. Preserve the 12 gallery slides and KappaDex position.
Do not claim WCAG conformance without manual and automated assessment.

## Subsequent phases
1. Design-system acceptance and refinement.
2. Editorial homepage and dedicated Studio Showcase, curated selected work.
3. Experience Lab, real product demonstrations and technical evidence.
4. Studio-wide Arcana backend, publishing and audience engagement.

## Studio navigator refinement — 2026-12-05
The existing leaf-and-circuit mark is isolated using a scoped header crop of the original PNG; the master logo and social preview are unchanged. Arcana uses a distinct geometric navigator emblem, the existing forest/verdigris/brass palette, local registry answers, contextual prompts and direct links. Original TableArc AI is retained as an explicit opt-in mode. No backend migration or expanded public access is implied. The accepted gallery now has ten original artwork-led slides, compact controls, and separate four-project featured recommendations; the earlier twelve-slide baseline is superseded.
