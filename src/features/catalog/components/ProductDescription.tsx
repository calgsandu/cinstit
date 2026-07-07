"use client";

import { useState } from "react";

interface ProductDescriptionProps {
  text: string;
}

// ~200 chars ≈ the 4-5 clamped lines; shorter texts never overflow the clamp,
// so the toggle only renders when there is actually hidden content.
const CLAMP_THRESHOLD = 200;

export default function ProductDescription({ text }: ProductDescriptionProps) {
  const [expanded, setExpanded] = useState(false);
  const isLong = text.length > CLAMP_THRESHOLD;

  return (
    <div>
      <p
        className={`max-w-[58ch] whitespace-pre-line text-base leading-7 text-cinstit-browndeschis/88 sm:text-lg md:text-[0.96rem] md:leading-6 lg:text-[1.02rem] lg:leading-7 xl:text-lg ${
          expanded ? "" : "line-clamp-5 md:line-clamp-4"
        }`}
      >
        {text}
      </p>
      {isLong && (
        <button
          type="button"
          onClick={() => setExpanded((value) => !value)}
          className="mt-1.5 text-sm font-semibold text-cinstit-brown underline decoration-cinstit-main decoration-2 underline-offset-4 transition-colors hover:text-cinstit-red"
        >
          {expanded ? "Citește mai puțin" : "Citește mai mult"}
        </button>
      )}
    </div>
  );
}
