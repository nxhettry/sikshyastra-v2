import { type MantineColorsTuple, createTheme } from "@mantine/core";

/** Screen 00 (design system): navy brand, gray neutrals, Geist + Noto Sans Devanagari. */

export const navy: MantineColorsTuple = [
  "#F3F7FD",
  "#E5EFFC",
  "#C6DBF7",
  "#96BDEF",
  "#5894DA",
  "#2562AB",
  "#02367B",
  "#012654",
  "#011B3D",
  "#011129",
];

export const gray: MantineColorsTuple = [
  "#F7F8FA",
  "#F3F4F6",
  "#E5E7EB",
  "#D1D5DB",
  "#9CA3AF",
  "#6B7280",
  "#4B5563",
  "#374151",
  "#1F2937",
  "#111827",
];

const SANS = "var(--font-geist-sans), var(--font-devanagari), system-ui, sans-serif";

export const theme = createTheme({
  primaryColor: "navy",
  primaryShade: 6,
  colors: { navy, gray },
  black: "#111827",
  white: "#FFFFFF",
  fontFamily: SANS,
  fontFamilyMonospace: "var(--font-geist-mono), ui-monospace, monospace",
  fontSizes: { xs: "12px", sm: "13px", md: "14px", lg: "16px", xl: "18px" },
  lineHeights: { xs: "1.42", sm: "1.46", md: "1.43", lg: "1.5", xl: "1.44" },
  radius: { xs: "4px", sm: "6px", md: "8px", lg: "12px", xl: "16px" },
  defaultRadius: "md",
  cursorType: "pointer",
  focusRing: "auto",
  headings: {
    fontFamily: SANS,
    fontWeight: "600",
    sizes: {
      h1: { fontSize: "28px", lineHeight: "36px", fontWeight: "650" },
      h2: { fontSize: "18px", lineHeight: "26px", fontWeight: "600" },
      h3: { fontSize: "16px", lineHeight: "24px", fontWeight: "600" },
      h4: { fontSize: "14px", lineHeight: "20px", fontWeight: "600" },
    },
  },
  shadows: {
    xs: "0 1px 2px rgba(17, 24, 39, 0.05)",
    sm: "0 2px 6px rgba(17, 24, 39, 0.08)",
    md: "0 8px 24px rgba(17, 24, 39, 0.12)",
    lg: "0 16px 40px rgba(17, 24, 39, 0.16)",
    xl: "0 24px 56px rgba(17, 24, 39, 0.2)",
  },
  components: {
    Card: { defaultProps: { radius: "lg", withBorder: true, padding: "lg" } },
    Paper: { defaultProps: { radius: "lg" } },
    Popover: { defaultProps: { shadow: "md", radius: "md" } },
    Menu: { defaultProps: { shadow: "md", radius: "md" } },
    Drawer: { defaultProps: { position: "right", size: "lg" } },
    Modal: { defaultProps: { radius: "lg", centered: true } },
    TextInput: { defaultProps: { size: "sm" } },
    Select: { defaultProps: { size: "sm" } },
    Button: { defaultProps: { size: "sm" } },
    Tabs: { defaultProps: { color: "navy" } },
  },
});
