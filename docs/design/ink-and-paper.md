# Ink & Paper

A custom theme-factory theme for RFP Orchestrator. Built for a document-review
product: the interface should read like a well-set page of paper, not a
dashboard of cards.

## Why this theme

The subject is enterprise procurement: long questionnaires, numbered questions,
approved boilerplate, citations, sign-off. That world has a visual vernacular —
ink on stock, hairlines, margin notes, stamps. The theme borrows from it instead
of from generic SaaS blue.

## Color Palette

| Token | Hex | Role |
| --- | --- | --- |
| Ink | `#101A2B` | Primary text, primary buttons, structural rules |
| Paper | `#FBFAF7` | App background (warm off-white, not gray) |
| Surface | `#FFFFFF` | Reading surfaces: answer panes, documents |
| Rule | `#E3E0D8` | Hairline dividers and borders |
| Muted ink | `#6F6B63` | Secondary text, metadata |
| Attention | `#B4741F` | Reserved for "needs a human": unreviewed drafts, low confidence |
| Verified | `#2F6B4F` | Approved / grounded |
| Danger | `#A33A3A` | Rejected / destructive |

Rules of use:

- **Attention amber is not decoration.** It only ever marks work that a person
  must look at. Never use it for emphasis.
- **No gradients.** No blurred background washes. Structure comes from rules
  and spacing.
- **One radius scale.** 8px on surfaces, 6px on controls, 4px on chips.
- **No drop shadows on content.** Shadows are reserved for overlays (dialogs,
  menus) that genuinely float above the page.

## Typography

| Role | Family | Notes |
| --- | --- | --- |
| Display | **Newsreader** (serif) | Page titles, landing headlines, section headings. Editorial authority, optical sizing. |
| UI / body | **Public Sans** | Everything else. Derived from the US Web Design System — the typeface of government forms and procurement documents. |
| Numerals | Public Sans, tabular | Every count, score, and percentage. |

Type scale (px): 12, 13, 15, 17, 22, 32, 48.
Line length: 65–75 characters for reading text (answers, sources).
Line height: 1.5 for UI, 1.6 for answer text.

Avoid: all-caps tracked eyebrow labels on every section, single words accented in
a different color inside a headline, middle-dot meta strings.

## Dark mode

Not shipped. The app renders Ink & Paper only; the previously defined `.dark`
class variables were removed rather than left inert. If dark mode is added
later, treat it as the same theme with paper and ink swapped: `#0C121B` ground,
`#EDE9E1` text, rules at `#2A323F`.

## Best Used For

Proposal management, security questionnaire response, compliance review,
contract redlines — any product where the artifact is a document and the job is
review.
