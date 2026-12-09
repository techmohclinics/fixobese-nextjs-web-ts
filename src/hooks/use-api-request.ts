"use client";

import { useCallback, useRef, useState } from "react";
import { apiRequest } from "@/lib/api/client";
import { AppError } from "@/lib/errors/app-error";
import type { ApiRequestOptions } from "@/types/api";

type ApiRequestState = {
  isLoading: boolean;
  error: AppError | Error | null;
  successMessage: string | undefined;
};

export default function useApiRequest() {
  const requestId = useRef(0);
  const pendingRequests = useRef(new Set<number>());
  const [state, setState] = useState<ApiRequestState>({
    isLoading: false,
    error: null,
    successMessage: undefined,
  });

  const execute = useCallback(
    async <T>(path: string, options: ApiRequestOptions = {}): Promise<T> => {
      const currentRequestId = ++requestId.current;
      pendingRequests.current.add(currentRequestId);
      setState({ isLoading: true, error: null, successMessage: undefined });
      try {
        const response = await apiRequest<T>(path, options);
        if (requestId.current === currentRequestId) {
          setState({
            isLoading: false,
            error: null,
            successMessage: response.message,
          });
        }
        return response.data;
      } catch (error) {
        const requestError =
          error instanceof Error ? error : new AppError({ kind: "unknown" });
        const isAbort = requestError.name === "AbortError";
        if (requestId.current === currentRequestId && !isAbort) {
          setState({
            isLoading: false,
            error: requestError,
            successMessage: undefined,
          });
        }
        throw requestError;
      } finally {
        pendingRequests.current.delete(currentRequestId);
        setState((current) => ({
          ...current,
          isLoading: pendingRequests.current.size > 0,
        }));
      }
    },
    [],
  );

  const reset = useCallback(() => {
    requestId.current += 1;
    pendingRequests.current.clear();
    setState({ isLoading: false, error: null, successMessage: undefined });
  }, []);

  return { ...state, execute, reset };
}
