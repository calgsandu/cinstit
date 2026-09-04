"use client";

import { useState } from "react";

interface ProductDescriptionProps {
  text: string;
}

// Phone-only: on a wide screen the text flows around the gallery and there is
// room to print it whole, so nothing is clamped and no toggle renders.
// ~300 chars ≈ the 6 clamped lines at phone width; shorter texts never overflow
// the clamp, so the toggle only appears when content is actually hidden.
const CLAMP_THRESHOLD = 300;

export default function ProductDescription({ text }: ProductDescriptionProps) {
  const [expanded, setExpanded] = useState(false);
  const isLong = text.length > CLAMP_THRESHOLD;

  return (
    <div>
      <p
        className={`whitespace-pre-line text-[0.95rem] leading-7 text-cinstit-browndeschis/88 sm:text-base ${
          expanded ? "" : "max-md:line-clamp-6"
        }`}
      >
        {text}
      </p>
      {isLong && (
        <button
          type="button"
          onClick={() => setExpanded((value) => !value)}
          className="mt-2 text-sm font-semibold text-cinstit-brown underline decoration-cinstit-main decoration-2 underline-offset-4 transition-colors hover:text-cinstit-red md:hidden"
        >
          {expanded ? "Citește mai puțin" : "Citește mai mult"}
        </button>
      )}
    </div>
  );
}
