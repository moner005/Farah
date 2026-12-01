# Frontend development rules

These rules apply to every future task in `Frontend/`.

1. Keep Arabic as the default. Support English copy in the shared public shell, public pages, and customer booking flow. Keep the owner and site administration dashboards in Arabic for this phase.
2. Support right-to-left layout in Arabic and left-to-right layout on localized English screens. Prefer logical CSS properties and keep direction independent of the color theme.
3. Design responsively for mobile, tablet, and desktop.
4. Keep TypeScript architecture clean, modular, and maintainable.
5. Build reusable components and centralize design tokens.
6. Integrate only with the real NestJS API.
7. Do not use mock business data, fake API responses, or hardcoded hall information.
8. Treat backend contracts as the authority for business data, permissions, pricing, payments, and availability.
9. The developer will manually provide the hero video at `public/videos/hero.mp4`.
10. Never modify `Backend/` without explicit authorization.
11. Preserve existing working functionality.
12. Follow `Frontend/README.md` functional requirements unless newer explicit instructions override them.
13. Never display `demo`, `showcase`, `تجريبي`, or `عرض توضيحي` in customer-facing product text.
14. Follow the agreed backend contract for Sham Cash payment simulation.
15. Run validation after every implementation phase.

## Visual identity

Use the Midnight Navy & Royal Gold palette. Dark Navy `#101E33`, Primary Navy `#14253D`, Secondary Navy `#1E314B`, Hover Navy `#2A405D`, Antique Gold `#B08D35`, Royal Gold `#D4AF67`, Champagne Gold `#EBD39C`, Ivory `#F7F5EF`, and White `#FFFFFF` define the brand. Keep light sections ivory and reserve semantic colors for success, warnings, errors, and calendar availability. Use Noto Naskh Arabic for headings, Amiri for the home hero and hall-owner application titles, and Tajawal for body and interface text. Keep shared tokens in `src/styles/global.css` and reuse the components in `src/components/ui/`.
