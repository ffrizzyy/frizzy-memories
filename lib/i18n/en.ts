export const en = {
  meta: {
    title: "frizzy.my.id",
    description: "A private collection of memories.",
  },
  nav: {
    home: "Home",
    back: "Back",
  },
  lang: {
    toggle: "Switch language",
    en: "English",
    id: "Bahasa Indonesia",
  },
  common: {
    skipToContent: "Skip to content",
  },
  footer: {
    removal: "To have a photo or memory removed, email",
  },
  gallery: {
    title: "Component gallery",
    description: "Dev-only reference for the design system.",
    buttons: "Buttons",
    chips: "Chips",
    typography: "Typography",
    visuallyHiddenNote: "Visually hidden text used as an example.",
  },
} as const;

type DeepString<T> = T extends string
  ? string
  : T extends object
    ? { [K in keyof T]: DeepString<T[K]> }
    : never;

export type Dict = DeepString<typeof en>;
