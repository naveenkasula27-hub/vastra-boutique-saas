"use client";
import { IconPrint } from "@/components/icons";

export default function PrintButton() {
  return (
    <button type="button" onClick={() => window.print()} className="btn btn-ghost">
      <IconPrint /> Print
    </button>
  );
}
