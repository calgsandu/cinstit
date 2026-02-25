"use client";

import { useMemo, useState } from "react";

export type AttributeSource = "existing" | "new";
export type AttributeDisplayMode = "all" | "linked" | "global";

type LinkedOption = {
  linkedToSubcategory: boolean;
};

type UseAttributeOptionStateParams = {
  initialAttributeSource?: AttributeSource;
  initialValueSource?: AttributeSource;
};

export function useAttributeOptionState<T extends LinkedOption>(
  options: T[],
  {
    initialAttributeSource = "existing",
    initialValueSource = "existing",
  }: UseAttributeOptionStateParams = {},
) {
  const [attributeSource, setAttributeSource] =
    useState<AttributeSource>(initialAttributeSource);
  const [valueSource, setValueSource] =
    useState<AttributeSource>(initialValueSource);
  const [attributeDisplayMode, setAttributeDisplayMode] =
    useState<AttributeDisplayMode>("all");

  const filteredAttributeOptions = useMemo(() => {
    return options.filter((option) => {
      if (attributeDisplayMode === "linked") return option.linkedToSubcategory;
      if (attributeDisplayMode === "global") return !option.linkedToSubcategory;
      return true;
    });
  }, [attributeDisplayMode, options]);

  const linkedAttributeOptions = useMemo(
    () => filteredAttributeOptions.filter((option) => option.linkedToSubcategory),
    [filteredAttributeOptions],
  );
  const globalAttributeOptions = useMemo(
    () => filteredAttributeOptions.filter((option) => !option.linkedToSubcategory),
    [filteredAttributeOptions],
  );

  return {
    attributeSource,
    setAttributeSource,
    valueSource,
    setValueSource,
    attributeDisplayMode,
    setAttributeDisplayMode,
    filteredAttributeOptions,
    linkedAttributeOptions,
    globalAttributeOptions,
  };
}
