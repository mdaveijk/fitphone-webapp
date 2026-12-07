export type IconName =
  | "phone"
  | "arrow"
  | "arrow-right"
  | "person"
  | "upload"
  | "check"
  | "shield"
  | "clock"
  | "chart"
  | "target"
  | "bolt"
  | "sprout"
  | "pause"
  | "play"
  | "home"
  | "grid"
  | "book"
  | "bulb"
  | "settings"
  | "flag"
  | "close"
  | "plus"
  | "graduation"
  | "briefcase"
  | "palette"
  | "dumbbell"
  | "people"
  | "moon"
  | "activity"
  | "edit";
const paths: Record<IconName, string> = {
  phone:
    "M8 3h8a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1ZM11 18h2",
  arrow: "m9 5 7 7-7 7",
  "arrow-right": "M4 12h16m-7-7 7 7-7 7",
  person: "M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM3 21v-1a9 7 0 0 1 18 0v1",
  upload: "M12 16V3m-5 5 5-5 5 5M4 15v5a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-5",
  check: "m5 12 4 4L19 6",
  shield: "M12 3 4 6v6c0 5 8 9 8 9s8-4 8-9V6l-8-3Zm-4 9 3 3 5-6",
  clock: "M12 7v5l3 2M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0",
  chart: "M5 20v-7m7 7V4m7 16V9",
  target: "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-5 0a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z",
  bolt: "m13 2-8 12h6l-1 8 9-12h-6l1-8Z",
  sprout: "M12 22v-9m0 3C6 16 3 12 3 7c5 0 9 3 9 9Zm0-3c0-6 3-10 9-10 0 6-3 10-9 10Z",
  pause: "M9 5v14m6-14v14",
  play: "M8 5v14l11-7L8 5Z",
  home: "m3 10 9-7 9 7v11h-6v-7H9v7H3V10Z",
  grid: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  book: "M12 5C9 3 6 3 2 4v15c4-1 7-1 10 1 3-2 6-2 10-1V4c-4-1-7-1-10 1Zm0 0v15",
  bulb: "M9 18h6m-5 3h4m-5-6c0-2-3-3-3-7a6 6 0 0 1 12 0c0 4-3 5-3 7H9Z",
  settings: "M10 3h4l.5 2.5 2 .8 2.2-1.4 2.8 2.8-1.4 2.2.8 2 2.1.5v4l-2.5.5-.8 2 1.4 2.2-2.8 2.8-2.2-1.4-2 .8-.5 2.5h-4l-.5-2.5-2-.8-2.2 1.4-2.8-2.8 1.4-2.2-.8-2L1 16.4v-4l2.5-.5.8-2-1.4-2.2 2.8-2.8 2.2 1.4 2-.8L10 3Z M15 14.4a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z",
  flag: "M4 22V3m0 1c6-5 10 5 16 0v11c-6 5-10-5-16 0",
  close: "m6 6 12 12M6 18 18 6",
  plus: "M12 5v14M5 12h14",
  graduation: "m2 9 10-5 10 5-10 5L2 9Zm4 2v5c3 3 9 3 12 0v-5m4-2v7",
  briefcase: "M9 6V4h6v2M3 7h18v13H3V7Zm0 5c5 3 13 3 18 0m-9 0v4",
  palette: "M12 3a9 9 0 1 0 0 18h1a2 2 0 0 0 1.5-3.3 1 1 0 0 1 .8-1.7H18a3 3 0 0 0 3-3c0-6-4-10-9-10ZM7 10h.1m3-3h.1m4.5 0h.1m2.8 3h.1",
  dumbbell: "M3 9v6m4-9v12m10-12v12m4-9v6M7 12h10M3 12h4m10 0h4",
  people: "M15 7a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM6 20v-1a6 5 0 0 1 12 0v1M6 5a2.5 2.5 0 0 0 0 5m12-5a2.5 2.5 0 0 1 0 5M2 18v-1a4 4 0 0 1 4-4m16 5v-1a4 4 0 0 0-4-4",
  moon: "M21 13a9 9 0 1 1-10-10 7.5 7.5 0 0 0 10 10Z",
  activity: "M2 12h5l3-7 4 14 3-7h5",
  edit: "m15 5 4 4M4 20l5-1L21 7l-4-4L5 15l-1 5Z",
};
export function Icon({ name, size = 22 }: { name: IconName; size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  );
}
