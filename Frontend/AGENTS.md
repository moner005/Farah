# Frontend development rules

These rules apply to every future task in `Frontend/`.

1. Use Arabic only for customer-facing interface text.
2. Support right-to-left layout throughout the application.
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

Use the Emerald & Antique Gold Luxury palette: dark emerald `#10372D`, primary emerald `#174B3B`, antique gold `#B08D35`, dark gold `#8C6B23`, gold hover `#9A7728`, light gold `#E0C580`, ivory `#F7F5EF`, white `#FFFFFF`, and text `#242C28`. Use Noto Naskh Arabic for headings and Tajawal for body and interface text. Keep shared tokens in `src/styles/global.css` and reuse the components in `src/components/ui/`.
