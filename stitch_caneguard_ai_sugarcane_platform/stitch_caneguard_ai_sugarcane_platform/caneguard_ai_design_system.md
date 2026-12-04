---
name: "CaneGuard AI Design System"
description: "Modern agri-tech design system for CaneGuard AI, an AI-powered sugarcane leaf disease detection platform for desktop web."
---

## Overview

CaneGuard AI is a desktop agri-tech platform built for farmers, agriculture students, and agronomists. The visual language balances scientific precision with field-ready warmth: calm sage-tinted surfaces, deep botanical greens, crisp typography, and subtle glassmorphism on hero and diagnostic result cards. Every interaction provides immediate visual feedback—from drag-and-drop glow states and scanning overlays to animated confidence gauges and toast notifications—so users feel confident and supported at every step.

## Colors

The palette anchors on deep botanical green (`#1B5E20`) and fresh lime (`#7CB342`) for primary actions and healthy agricultural cues, supported by semantic amber (`#F9A825`) for warnings/low-confidence states, crimson (`#C62828`) for diseased/error states, and forest green (`#2E7D32`) for healthy/success states. Light mode rests on a soft botanical off-white (`#F7FAF5`) with pure white cards; dark mode uses deep slate-forest neutrals (`#101412` and `#181C1A`) to prevent halation and preserve contrast.

```yaml
colors:
  brand-green: "#1B5E20"
  brand-lime: "#7CB342"
  brand-amber: "#F9A825"
  success: "#2E7D32"
  on-success: "#FFFFFF"
  warning: "#F9A825"
  on-warning: "#181C1A"
  danger: "#C62828"
  on-danger: "#FFFFFF"
  light:
    primary: "#1B5E20"
    on-primary: "#FFFFFF"
    primary-container: "#DCE5D6"
    on-primary-container: "#003909"
    secondary: "#3C6A00"
    on-secondary: "#FFFFFF"
    secondary-container: "#EBF4E4"
    on-secondary-container: "#1D3700"
    tertiary: "#835400"
    on-tertiary: "#FFFFFF"
    tertiary-container: "#FFEEDD"
    on-tertiary-container: "#462B00"
    error: "#C62828"
    on-error: "#FFFFFF"
    error-container: "#FFDAD6"
    on-error-container: "#93000A"
    background: "#F7FAF5"
    on-background: "#181C1A"
    surface: "#FFFFFF"
    surface-dim: "#E6E9E4"
    surface-bright: "#FFFFFF"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#F7FAF5"
    surface-container: "#F1F4EF"
    surface-container-high: "#ECEFEA"
    surface-container-highest: "#E0E3DF"
    on-surface: "#181C1A"
    surface-variant: "#DCE5D6"
    on-surface-variant: "#41493E"
    outline: "#717A6D"
    outline-variant: "#C0C9BB"
  dark:
    primary: "#91D78A"
    on-primary: "#003909"
    primary-container: "#1B5E20"
    on-primary-container: "#C8FFBF"
    secondary: "#9DD761"
    on-secondary: "#1D3700"
    secondary-container: "#2C5000"
    on-secondary-container: "#D1FFA0"
    tertiary: "#FFB957"
    on-tertiary: "#462B00"
    tertiary-container: "#643F00"
    on-tertiary-container: "#FFEEDD"
    error: "#FFB4AB"
    on-error: "#690005"
    error-container: "#93000A"
    on-error-container: "#FFDAD6"
    background: "#101412"
    on-background: "#E0E3DF"
    surface: "#181C1A"
    surface-dim: "#101412"
    surface-bright: "#272B28"
    surface-container-lowest: "#0B0F0D"
    surface-container-low: "#181C1A"
    surface-container: "#1C211E"
    surface-container-high: "#272B28"
    surface-container-highest: "#323633"
    on-surface: "#E0E3DF"
    surface-variant: "#2A3328"
    on-surface-variant: "#C0C9BB"
    outline: "#8A9386"
    outline-variant: "#41493E"
```

## Typography

**Poppins** gives headings and metrics a modern, approachable geometric authority, while **Inter** ensures crisp legibility across dense agronomic data, tables, and multi-language labels (minimum 16px for body copy). **Source Code Pro** is reserved for scan IDs, model versions, and tabular numeric readouts.

Icons: Lucide

```yaml
typography:
  display-lg:
    fontFamily: "Poppins"
    fontSize: 48px
    fontWeight: 700
    lineHeight: 56px
    letterSpacing: -0.75px
  display-lg-mobile:
    fontFamily: "Poppins"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 38px
    letterSpacing: -0.5px
  display-md:
    fontFamily: "Poppins"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 44px
    letterSpacing: -0.5px
  display-md-mobile:
    fontFamily: "Poppins"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Poppins"
    fontSize: 28px
    fontWeight: 600
    lineHeight: 36px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Poppins"
    fontSize: 22px
    fontWeight: 600
    lineHeight: 30px
    letterSpacing: 0px
  title-lg:
    fontFamily: "Poppins"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 26px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Inter"
    fontSize: 18px
    fontWeight: 400
    lineHeight: 28px
    letterSpacing: 0px
  body-md:
    fontFamily: "Inter"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Inter"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: 0px
  label-md:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0.1px
  label-sm:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.25px
  mono-sm:
    fontFamily: "Source Code Pro"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0px
```

## Layout & Spacing

Designed exclusively for desktop viewports (1280px to 1920px wide) using a centered max-width container (`1440px`) with a 12-column CSS Grid, `24px` column gutters, and `32px` page margins. A strict `8px` spacing scale (`4px` half-step for compact badges/chips) keeps vertical rhythm consistent across dashboards, split diagnostic views, and library grids.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 48px
  page-margin: 32px
```

## Elevation & Depth

Cards sit on clean surface tiers (`surface-container-low` background with `surface` white cards in light mode) paired with soft, diffused green-tinted shadows (`0 8px 30px rgba(27, 94, 32, 0.06)`) and `1px` hairline borders (`outline-variant`). Hero cards, sticky navigation, and diagnostic result panels use subtle glassmorphism (`backdrop-blur-md` with translucent surface fills).

## Shapes

Cards, diagnostic viewers, and modals use `16px` (`rounded-lg`) corners to feel approachable yet structured. Interactive controls—buttons, inputs, and dropdowns—use `12px` (`rounded-md`). Status badges, filter chips, and severity pills use `9999px` (`rounded-full`).

```yaml
rounded:
  sm: 6px
  DEFAULT: 12px
  md: 12px
  lg: 16px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Motion is crisp, organic, and responsive: buttons lift (`-2px`) on hover and compress (`scale(0.98)`) on press; cards elevate smoothly with subtle image zoom; confidence gauges, prediction bars, and stat counters animate on enter; and scanning overlays sweep smoothly across leaf imagery. All animations respect `prefers-reduced-motion` and animate only `transform`, `opacity`, and color.

```yaml
motion:
  state-change:
    duration: 150ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 280ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 180ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone of voice:** Calm, practical, and trustworthy—written for farmers, students, and agronomists alike. Avoids hype or jargon; pairs technical terms (such as "Confidence" or "Grad-CAM") with plain-language tooltips.
- **Capitalisation:** Sentence case for headings, body copy, and table cells; concise verb-first labels on actions (`Analyze Leaf`, `Download PDF Report`, `Scan Another Leaf`).
- **Disclaimers & safety:** Diagnostic results always include a clear reminder that AI predictions are decision-support tools and not a substitute for expert agronomist advice.
- **Numbers & units:** Percentages, confidence scores, and dates use `tabular-nums` (`94.2%`, `Dec 4, 2026`).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Table** → `@components/table.html` — `table-standard`, `table-interactive`, `table-selectable`
- **Tabs** → `@components/tabs.html` — `tabs-horizontal`, `tabs-with-icon`
