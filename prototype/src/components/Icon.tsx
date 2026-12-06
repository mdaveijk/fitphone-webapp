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
  | "close"
  | "plus";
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
  close: "m6 6 12 12M6 18 18 6",
  plus: "M12 5v14M5 12h14",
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
