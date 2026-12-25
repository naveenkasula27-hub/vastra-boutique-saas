"use client";
import { useFormStatus } from "react-dom";

export default function SubmitButton({ children, className = "btn btn-accent w-full py-2.5", pendingText }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={className}>
      {pending ? pendingText || "Working…" : children}
    </button>
  );
}
