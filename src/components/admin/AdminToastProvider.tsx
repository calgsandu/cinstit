"use client";

import { Slide, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

export function AdminToastProvider() {
  return (
    <ToastContainer
      position="top-right"
      autoClose={3200}
      hideProgressBar={false}
      newestOnTop
      closeOnClick
      pauseOnHover
      draggable
      theme="light"
      transition={Slide}
      icon={false}
      toastClassName={(context) =>
        `admin-toast admin-toast--${context?.type ?? "default"}`
      }
      progressClassName="admin-toast-progress"
    />
  );
}
