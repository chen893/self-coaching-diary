// 通用 Tauri 命令调用 Hook

import { invoke } from "@tauri-apps/api/core";
import { useCallback, useState } from "react";

type CommandResult<T> = {
  data: T | null;
  error: string | null;
  isLoading: boolean;
};

export function useTauriCommand<T, A extends unknown[]>(
  command: string
): [(...args: A) => Promise<T>, CommandResult<T>] {
  const [result, setResult] = useState<CommandResult<T>>({
    data: null,
    error: null,
    isLoading: false,
  });

  const execute = useCallback(
    async (...args: A): Promise<T> => {
      setResult({ data: null, error: null, isLoading: true });
      try {
        const data = await invoke<T>(command, args[0] as Record<string, unknown>);
        setResult({ data, error: null, isLoading: false });
        return data;
      } catch (error) {
        const errorMessage = String(error);
        setResult({ data: null, error: errorMessage, isLoading: false });
        throw error;
      }
    },
    [command]
  );

  return [execute, result];
}
