"use client";

import { useCallback, useRef, useState } from "react";
import { checkPdfFile } from "@/features/parse-invoice/model/check-pdf-file";
import type { ParsedInvoice } from "@/features/parse-invoice/model/types";
import { getErrorMessage, NETWORK_ERROR_MESSAGE } from "@/shared/lib/app-error";

type ParseState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "success"; invoice: ParsedInvoice }
  | { status: "error"; message: string };

function readErrorMessage(payload: unknown): string {
  if (typeof payload === "object" && payload !== null && "error" in payload) {
    const { error } = payload;

    if (typeof error === "object" && error !== null && "message" in error) {
      if (typeof error.message === "string") {
        return error.message;
      }
    }
  }

  return getErrorMessage("INTERNAL");
}

export function useParseInvoice() {
  const [state, setState] = useState<ParseState>({ status: "idle" });
  const isBusy = useRef(false);

  const parse = useCallback(async (file: File) => {
    if (isBusy.current) {
      return;
    }

    const problem = checkPdfFile(file);

    if (problem !== null) {
      setState({ status: "error", message: problem });
      return;
    }

    isBusy.current = true;
    setState({ status: "loading" });

    try {
      const body = new FormData();
      body.append("file", file);

      let response: Response;

      try {
        response = await fetch("/api/parse", { method: "POST", body });
      } catch {
        setState({ status: "error", message: NETWORK_ERROR_MESSAGE });
        return;
      }

      const payload: unknown = await response.json().catch(() => null);

      if (response.ok && payload !== null) {
        setState({ status: "success", invoice: payload as ParsedInvoice });
      } else {
        setState({ status: "error", message: readErrorMessage(payload) });
      }
    } finally {
      isBusy.current = false;
    }
  }, []);

  return { state, parse };
}
