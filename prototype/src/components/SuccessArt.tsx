import { Check, Plus } from "lucide-react";
import { Icon } from "./Icon";

export function SuccessArt() {
  return (
    <div className="journal-success-art" aria-hidden="true">
      <span className="journal-success-ring journal-success-outer" />
      <span className="journal-success-ring journal-success-inner" />
      <span className="journal-success-ring journal-success-check"><Icon glyph={Check} size="featured" /></span>
      {Array.from({ length: 5 }, (_, index) => <span className="journal-sparkle" key={index}><Icon glyph={Plus} size="navigation" /></span>)}
    </div>
  );
}
