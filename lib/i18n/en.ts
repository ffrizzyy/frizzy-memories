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
  memory: {
    people: "People",
    tags: "Tags",
    copy: "Copy link",
    copied: "Link copied",
    close: "Close photo",
    previous: "Previous photo",
    next: "Next photo",
    types: {
      photo: "Photo",
      video: "Video",
      story: "Story",
      voice: "Voice",
    },
  },
  timeline: {
    title: "Timeline",
    description: "Every memory, newest first.",
    empty: "No memories have been shared yet.",
  },
  search: {
    title: "Search",
    description: "Find a memory by words, person or tag.",
    query: "Words",
    queryPlaceholder: "Beach, birthday, …",
    person: "Person",
    anyPerson: "Anyone",
    tag: "Tag",
    anyTag: "Any tag",
    submit: "Search",
    hint: "Type something to start searching.",
    empty: "Nothing matched. Try another word or filter.",
    previous: "Previous",
    next: "Next",
  },
  errors: {
    notFoundTitle: "This page does not exist",
    notFoundBody:
      "The link may be wrong, or the memory is no longer shared.",
    home: "Back to home",
    errorTitle: "Something went wrong",
    errorBody: "Please try again in a moment.",
    retry: "Try again",
  },
  gallery: {
    title: "Component gallery",
    description: "Dev-only reference for the design system.",
    buttons: "Buttons",
    chips: "Chips",
    typography: "Typography",
    visuallyHiddenNote: "Visually hidden text used as an example.",
  },
  landing: {
    profileName: "Frizzy",
    role: "Keeper of my people’s memories",
    badge: "Personal archive",
    status: "Open",
    idLabel: "Website",
    idValue: "frizzy.my.id",
    welcome: "Welcome to\nmy memories",
    stepProfile: "My profile",
    stepWelcome: "Welcome",
    stepEveryone: "Everyone",
    hintProfile: "Hold to go faster. Click or scroll to come in.",
    hintWelcome: "Click or scroll to meet everyone.",
    hintEveryone: "Drag to turn. Click the front photo to open their page.",
    hintEveryoneEmpty: "Scroll up to go back.",
    aboutMe: "About me",
    welcomeLabel: "Welcome",
    peopleStage: "People",
    allPeople: "All people",
    empty: "No one has a cover photo yet.",
  },
  person: {
    memories: "Memories",
    empty: "No memories have been shared for this person yet.",
    photos: "Photos",
    deckHint:
      "Tap the front photo to open that memory. Drag or use the arrow keys to flip through them.",
    pause: "Pause rotation",
    play: "Play rotation",
    previous: "Previous photo",
    next: "Next photo",
  },
  guestbook: {
    title: "Guestbook",
    note: "Messages appear after the owner approves them.",
    name: "Your name",
    namePlaceholder: "Your name",
    message: "Your message",
    messagePlaceholder: "Write something you remember…",
    submit: "Send message",
    sending: "Sending…",
    thankYou: "Thank you, it will show after approval.",
    empty: "No messages yet. You can be the first to write one.",
    invalid: "Please check your name and message.",
    tooFast: "That was a little quick. Please try again.",
    rateLimited: "You have sent a few messages already. Please try again later.",
    error: "The message could not be sent. Please try again.",
    previous: "Previous",
    next: "Next",
  },
} as const;

type DeepString<T> = T extends string
  ? string
  : T extends object
    ? { [K in keyof T]: DeepString<T[K]> }
    : never;

export type Dict = DeepString<typeof en>;
