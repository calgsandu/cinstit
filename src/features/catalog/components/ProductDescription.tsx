"use client";

import { useState } from "react";
import { parseDescriptionBlocks } from "@/features/catalog/description-blocks";

interface ProductDescriptionProps {
  text: string;
}

// Phone-only: on a wide screen the text flows around the gallery and there is
// room to print it whole. At phone width there is no second column to absorb a
// supplier document, and the longest ones run past 3000 characters.
// ~450 chars ≈ the collapsed height below, so the toggle only appears when
// content is actually hidden.
const COLLAPSE_THRESHOLD = 450;

// Markers render inside the line box (list-inside) so the list wraps around the
// floated gallery like any other text. A hanging indent would leave the bullets
// stranded underneath the image.
const LIST_CLASS =
  "mt-2 list-disc list-inside space-y-1.5 marker:text-cinstit-main";

export default function ProductDescription({ text }: ProductDescriptionProps) {
  const [expanded, setExpanded] = useState(false);
  const blocks = parseDescriptionBlocks(text);
  const isLong = text.length > COLLAPSE_THRESHOLD;
  const collapsed = isLong && !expanded;

  return (
    <div>
      {/* The fade lives inside the clipped box, not around it: on the wrapper it
          also covered the toggle underneath and greyed it out. */}
      <div
        className={`relative text-[0.95rem] leading-7 text-cinstit-browndeschis/88 sm:text-base ${
          collapsed ? "max-md:max-h-72 max-md:overflow-hidden" : ""
        }`}
      >
        {blocks.map((block, index) => {
          if (block.kind === "heading") {
            return (
              <h3
                key={index}
                className="mt-6 text-[1rem] font-semibold text-cinstit-brown first:mt-0 sm:text-[1.05rem]"
              >
                {block.text}
              </h3>
            );
          }

          if (block.kind === "list") {
            return (
              <ul key={index} className={LIST_CLASS}>
                {block.items.map((item, itemIndex) => (
                  <li key={itemIndex}>{item}</li>
                ))}
              </ul>
            );
          }

          return (
            <p
              key={index}
              className="mt-3 whitespace-pre-line first:mt-0 [&+ul]:mt-2"
            >
              {block.text}
            </p>
          );
        })}

        {collapsed && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-cinstit-secondary to-transparent md:hidden"
          />
        )}
      </div>

      {isLong && (
        <button
          type="button"
          onClick={() => setExpanded((value) => !value)}
          className="mt-3 text-sm font-semibold text-cinstit-brown underline decoration-cinstit-main decoration-2 underline-offset-4 transition-colors hover:text-cinstit-red md:hidden"
        >
          {expanded ? "Citește mai puțin" : "Citește mai mult"}
        </button>
      )}
    </div>
  );
}
