# DESIGN.md — Dark Interface Design System

## 1. Design Philosophy

This application uses a dark, professional interface designed for developer tools.

The visual language must communicate:

- Professionalism.
- Minimalism.
- Technical sophistication.
- Visual clarity.
- Low eye strain.
- Consistency across all interface components.

The design should prioritize content over decoration.

Avoid excessive gradients, shadows, bright colors, unnecessary borders, and oversized interface elements.

The overall appearance should feel like a professional desktop developer application.

---

## 2. Color Palette

### 2.1 Background Colors

| Token | HEX | Usage |
|---|---|---|
| `--bg-primary` | `#121212` | Main application background |
| `--bg-secondary` | `#191919` | Secondary panels |
| `--bg-tertiary` | `#202020` | Cards and containers |
| `--bg-elevated` | `#262626` | Modals and floating elements |
| `--bg-hover` | `#2B2B2B` | Hover states |
| `--bg-active` | `#333333` | Active selections |

### 2.2 Text Colors

| Token | HEX | Usage |
|---|---|---|
| `--text-primary` | `#E5E5E5` | Main text |
| `--text-secondary` | `#A0A0A0` | Secondary text |
| `--text-muted` | `#777777` | Disabled and subtle text |
| `--text-inverse` | `#121212` | Text on light backgrounds |

### 2.3 Border Colors

| Token | HEX | Usage |
|---|---|---|
| `--border-primary` | `#303030` | Standard borders |
| `--border-secondary` | `#262626` | Subtle separators |
| `--border-focus` | `#3498DB` | Focus indicators |

### 2.4 Accent Colors

| Token | HEX | Usage |
|---|---|---|
| `--accent-primary` | `#3498DB` | Primary actions |
| `--accent-hover` | `#4AA8E8` | Hover actions |
| `--accent-muted` | `#193B52` | Subtle accent backgrounds |
| `--accent-purple` | `#A78BFA` | Secondary highlights |
| `--accent-cyan` | `#67C7D4` | Informational elements |

### 2.5 Semantic Colors

| Token | HEX | Usage |
|---|---|---|
| `--success` | `#3FB950` | Success states |
| `--success-bg` | `#173B27` | Success backgrounds |
| `--warning` | `#D29922` | Warning states |
| `--warning-bg` | `#3B2D16` | Warning backgrounds |
| `--danger` | `#F85149` | Errors and destructive actions |
| `--danger-bg` | `#421C1C` | Error backgrounds |
| `--info` | `#58A6FF` | Information |

---

## 3. Typography

Use a modern, neutral sans-serif font.

### Font stack

```css
font-family:
  Inter,
  -apple-system,
  BlinkMacSystemFont,
  "Segoe UI",
  sans-serif;
```

### Typography scale

| Element | Size | Weight |
|---|---:|---:|
| Page title | 24px | 600 |
| Section title | 18px | 600 |
| Component title | 15px | 600 |
| Body text | 14px | 400 |
| Secondary text | 13px | 400 |
| Labels | 12px | 500 |
| Small metadata | 11px | 400 |

### Typography rules

- Use normal letter spacing.
- Avoid excessively bold typography.
- Maintain strong readability.
- Use muted text for secondary information.
- Use monospace typography for code and technical data.

Recommended monospace font:

```css
font-family:
  "JetBrains Mono",
  "Fira Code",
  Consolas,
  monospace;
```

---

## 4. Layout System

The interface should follow a compact desktop-oriented layout.

### General rules

- Use a consistent spacing system.
- Keep layouts aligned.
- Avoid excessive empty space.
- Prefer clear visual hierarchy.
- Use subtle separation between sections.

### Spacing scale

| Token | Value |
|---|---:|
| `--space-1` | 4px |
| `--space-2` | 8px |
| `--space-3` | 12px |
| `--space-4` | 16px |
| `--space-5` | 20px |
| `--space-6` | 24px |
| `--space-8` | 32px |
| `--space-10` | 40px |

### Border radius

| Token | Value |
|---|---:|
| `--radius-sm` | 4px |
| `--radius-md` | 6px |
| `--radius-lg` | 8px |
| `--radius-xl` | 10px |

Prefer small border radii instead of highly rounded components.

---

## 5. Component Styling

### Buttons

Primary buttons:

- Background: `#3498DB`
- Text: `#FFFFFF`
- Border radius: `6px`
- Height: 34–38px
- Font weight: 500

Secondary buttons:

- Background: `#262626`
- Text: `#E5E5E5`
- Border: `1px solid #303030`

Ghost buttons:

- Transparent background.
- No visible border.
- Muted text.
- Subtle hover background.

### Inputs

- Background: `#191919`
- Text: `#E5E5E5`
- Border: `1px solid #303030`
- Border radius: `6px`
- Height: 36–40px.

Focus state:

- Border color: `#3498DB`
- Use a subtle focus ring.
- Never use a bright, oversized glow.

### Cards and panels

- Background: `#191919` or `#202020`.
- Border: `1px solid #303030`.
- Border radius: `8px`.
- Avoid heavy shadows.
- Separate content through spacing rather than decoration.

### Tables

- Header background: `#191919`.
- Row background: `#121212`.
- Hover background: `#202020`.
- Borders: `#262626`.
- Primary text: `#E5E5E5`.
- Secondary text: `#A0A0A0`.

Table rows should be compact and easy to scan.

### Sidebar

- Background: `#191919`.
- Border-right: `1px solid #303030`.
- Navigation text: `#A0A0A0`.
- Active navigation background: `#262626`.
- Active navigation text: `#E5E5E5`.
- Active indicator: `#3498DB`.

### Modals and dialogs

- Background: `#202020`.
- Border: `1px solid #303030`.
- Border radius: `8px`.
- Overlay: `rgba(0, 0, 0, 0.65)`.

### Segmented control

Used to switch between mutually exclusive views (for example, variables view and text editor). Built with native radio buttons of the same group, visually hidden but keyboard accessible.

- Container: background `#121212`, border `1px solid #303030`, radius `6px`, padding `2px`.
- Option: icon only (16px) with tooltip, `24px` high, radius `4px`.
- Inactive option: icon `#777777`; on hover, background `#2B2B2B`.
- Selected option: background `#333333`, icon `#E5E5E5`, `--shadow-sm`.
- Keyboard focus: `1px` outline in `#3498DB`.

### Autocomplete list

- Background: `#262626`.
- Border: `1px solid #303030`.
- Border radius: `6px`, `--shadow-md`.
- Items: monospace, `28px` high; selected item background `#333333`.
- Secondary detail (for example, the source file): 11px, `#777777`.

---

## 6. Code Editor Styling

For code editors, use a dark syntax highlighting palette.

| Element | HEX |
|---|---|
| Editor background | `#121212` |
| Default text | `#D4D4D4` |
| Keywords | `#C792EA` |
| Strings | `#A5D6FF` |
| Numbers | `#79C0FF` |
| Functions | `#82AAFF` |
| Variables | `#E5C07B` |
| Comments | `#8B949E` |
| Operators | `#D4D4D4` |

Use monospace fonts and preserve sufficient contrast between syntax categories.

These colors are available as the `--syntax-text`, `--syntax-variable`, `--syntax-keyword`, `--syntax-string` and `--syntax-comment` tokens.

Editor layout:

- Border `1px solid #303030`, radius `6px`; the border turns `#3498DB` while the editor has focus.
- Line numbers in a gutter with background `#191919`, text `#777777` and a `1px solid #262626` right border.
- Line height `20px`, no line wrapping (horizontal scroll instead).

---

## 7. Icons

Use simple outline icons.

Recommended icon libraries:

- Lucide.
- Tabler Icons.
- Phosphor Icons.

Rules:

- Default icon size: 16px.
- Toolbar icon size: 18px.
- Navigation icon size: 18px.
- Use consistent stroke widths.
- Avoid mixing filled and outlined icon styles unnecessarily.

Default icon color: `#A0A0A0`.

Active icon color: `#E5E5E5`.

---

## 8. Shadows and Elevation

Keep shadows subtle.

```css
--shadow-sm:
  0 1px 2px rgba(0, 0, 0, 0.25);

--shadow-md:
  0 4px 12px rgba(0, 0, 0, 0.30);

--shadow-lg:
  0 12px 32px rgba(0, 0, 0, 0.40);
```

Use elevation only when necessary to communicate hierarchy.

Do not use shadows as a substitute for clear layout structure.

---

## 9. Interaction States

Every interactive component must have consistent states.

### Hover

- Slightly lighten the background.
- Maintain text readability.
- Avoid scale animations.

### Active

- Use a slightly brighter background.
- Preserve a clear indication of selection.

### Focus

- Use the accent blue.
- Provide visible keyboard focus indicators.

### Disabled

- Reduce contrast.
- Disable pointer interaction.
- Maintain sufficient readability.

### Transitions

```css
transition:
  background-color 150ms ease,
  border-color 150ms ease,
  color 150ms ease;
```

Avoid unnecessary animations and excessive motion.

---

## 10. CSS Design Tokens

Implement the design system using centralized CSS variables.

```css
:root {
  color-scheme: dark;

  /* Backgrounds */
  --bg-primary: #121212;
  --bg-secondary: #191919;
  --bg-tertiary: #202020;
  --bg-elevated: #262626;
  --bg-hover: #2B2B2B;
  --bg-active: #333333;

  /* Text */
  --text-primary: #E5E5E5;
  --text-secondary: #A0A0A0;
  --text-muted: #777777;
  --text-inverse: #121212;

  /* Borders */
  --border-primary: #303030;
  --border-secondary: #262626;
  --border-focus: #3498DB;

  /* Accent */
  --accent-primary: #3498DB;
  --accent-hover: #4AA8E8;
  --accent-muted: #193B52;
  --accent-purple: #A78BFA;
  --accent-cyan: #67C7D4;

  /* Semantic */
  --success: #3FB950;
  --warning: #D29922;
  --danger: #F85149;
  --info: #58A6FF;

  /* Spacing */
  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;
  --space-5: 20px;
  --space-6: 24px;
  --space-8: 32px;

  /* Radius */
  --radius-sm: 4px;
  --radius-md: 6px;
  --radius-lg: 8px;
  --radius-xl: 10px;

  /* Shadows */
  --shadow-sm: 0 1px 2px rgba(0, 0, 0, 0.25);
  --shadow-md: 0 4px 12px rgba(0, 0, 0, 0.30);
  --shadow-lg: 0 12px 32px rgba(0, 0, 0, 0.40);

  /* Typography */
  --font-sans: Inter, sans-serif;
  --font-mono: "JetBrains Mono", monospace;
}
```

---

## 11. Implementation Guidelines

When implementing new screens or components:

1. Always use the centralized design tokens.
2. Never introduce arbitrary colors without updating the design system.
3. Maintain consistent spacing and typography.
4. Reuse existing components whenever possible.
5. Preserve the dark visual identity throughout the application.
6. Use semantic colors only for meaningful feedback.
7. Ensure accessibility and sufficient color contrast.
8. Make layouts responsive without losing the compact desktop aesthetic.
9. Avoid unnecessary gradients and decorative effects.
10. Maintain consistency across all application modules.

---

## 12. Final Design Direction

The final interface should resemble a sophisticated developer tool.

Visual priorities:

1. Dark charcoal backgrounds.
2. Graphite panels and surfaces.
3. Soft gray typography.
4. Restrained blue accents.
5. Thin and subtle borders.
6. Compact components.
7. Minimal shadows.
8. Clear visual hierarchy.
9. Consistent interaction states.
10. Functional simplicity.

**Core principle:**

Build a clean, understated, professional dark interface where functionality and content take priority over decoration.

The goal is a cohesive, project-specific visual language, not a generic dark dashboard aesthetic.

Note: The palette in this document is the single source of truth for this project's color tokens.
