import { useState } from "react";
import { Mountain } from "lucide-react";
import { preferredHill, setPreferredHill, type HillMode } from "./king-of-the-hill";

// Home screen: the hill for new games, classic (d4-e5) or big (c3-f6), remembered on this device.
export function HillPicker() {
  const [value, setValue] = useState<HillMode>(preferredHill);
  const options: { id: HillMode; label: string; title: string }[] = [
    { id: "classic", label: "Classic", title: "The four centre squares" },
    { id: "big", label: "Big", title: "The sixteen squares from c3 to f6" }
  ];
  return (
    <div className="clock-pick" role="radiogroup" aria-label="Hill for new games">
      <span className="clock-pick-label">
        <Mountain aria-hidden="true" size={16} />
        Hill
      </span>
      {options.map((option) => (
        <button
          key={option.id}
          type="button"
          role="radio"
          aria-checked={value === option.id}
          title={option.title}
          data-hill={option.id}
          onClick={() => {
            setValue(option.id);
            setPreferredHill(option.id);
          }}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
