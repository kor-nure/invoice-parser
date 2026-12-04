"use client";

import { useState, type ChangeEvent, type DragEvent } from "react";

type UploadDropzoneProps = {
  isLoading: boolean;
  onFile: (file: File) => void;
};

export function UploadDropzone({ isLoading, onFile }: UploadDropzoneProps) {
  const [isDragging, setIsDragging] = useState(false);

  function handleDragOver(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    if (!isLoading) {
      setIsDragging(true);
    }
  }

  function handleDragLeave() {
    setIsDragging(false);
  }

  function handleDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setIsDragging(false);

    const file = event.dataTransfer.files[0];

    if (file && !isLoading) {
      onFile(file);
    }
  }

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    if (file) {
      onFile(file);
    }

    event.target.value = "";
  }

  return (
    <label
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      aria-busy={isLoading}
      className={[
        "flex min-h-48 cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-6 py-10 text-center transition-colors",
        "has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-zinc-900 has-[:focus-visible]:ring-offset-2 dark:has-[:focus-visible]:ring-zinc-100",
        isDragging
          ? "border-zinc-900 bg-zinc-100 dark:border-zinc-100 dark:bg-zinc-900"
          : "border-zinc-300 bg-white hover:border-zinc-500 dark:border-zinc-700 dark:bg-zinc-950 dark:hover:border-zinc-500",
        isLoading ? "pointer-events-none opacity-80" : "",
      ].join(" ")}
    >
      <input
        type="file"
        accept="application/pdf,.pdf"
        disabled={isLoading}
        onChange={handleChange}
        className="sr-only"
      />
      {isLoading ? (
        <>
          <span
            aria-hidden="true"
            className="h-6 w-6 animate-spin rounded-full border-2 border-zinc-300 border-t-zinc-900 dark:border-zinc-700 dark:border-t-zinc-100"
          />
          <span className="text-base font-medium">Reading your invoice…</span>
          <span className="text-sm text-zinc-500">This can take a few seconds.</span>
        </>
      ) : (
        <>
          <span className="text-base font-medium">Drop a PDF invoice here</span>
          <span className="text-sm text-zinc-500">or click to browse (max 10 MB)</span>
        </>
      )}
    </label>
  );
}
