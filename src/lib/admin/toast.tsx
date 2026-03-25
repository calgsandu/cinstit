"use client";

import type { ReactNode } from "react";
import { toast } from "react-toastify";

export const adminToastDisplayOptions = {
  autoClose: 12000,
  closeOnClick: false,
} as const;

const extractAdminErrorMessage = (data: unknown, fallbackError: string) => {
  if (data instanceof Error) {
    return data.message;
  }

  if (typeof data === "string") {
    return data;
  }

  if (
    typeof data === "object" &&
    data !== null &&
    "message" in data &&
    typeof data.message === "string"
  ) {
    return data.message;
  }

  return fallbackError;
};

export const renderAdminToastError = (
  data: unknown,
  fallbackError: string,
): ReactNode => {
  const message = extractAdminErrorMessage(data, fallbackError);
  const lines = message
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length <= 1) {
    return message;
  }

  return (
    <div className="space-y-1">
      {lines.map((line, index) => (
        <div key={`${index}-${line}`}>{line}</div>
      ))}
    </div>
  );
};

export const createAdminToastOptions = (
  pending: string,
  success: string,
  fallbackError: string,
) => ({
  pending,
  success,
  error: {
    render({ data }: { data: unknown }) {
      return renderAdminToastError(data, fallbackError);
    },
    ...adminToastDisplayOptions,
  },
});

export const showAdminErrorToast = (data: unknown, fallbackError: string) =>
  toast.error(renderAdminToastError(data, fallbackError), adminToastDisplayOptions);
