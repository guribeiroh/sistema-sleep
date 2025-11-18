"use client";

import { useState, useCallback, useRef } from "react";

interface ConfirmOptions {
  title: string;
  description: string;
  confirmText?: string;
  cancelText?: string;
  variant?: "default" | "destructive";
}

interface ConfirmState extends ConfirmOptions {
  isOpen: boolean;
  onConfirm: () => void;
}

export function useConfirm() {
  const [confirmState, setConfirmState] = useState<ConfirmState>({
    isOpen: false,
    title: "",
    description: "",
    confirmText: "Confirmar",
    cancelText: "Cancelar",
    variant: "default",
    onConfirm: () => {},
  });
  const resolverRef = useRef<((value: boolean) => void) | null>(null);

  const confirm = useCallback(
    (options: ConfirmOptions): Promise<boolean> => {
      return new Promise((resolve) => {
        if (resolverRef.current) {
          resolverRef.current(false);
        }

        resolverRef.current = resolve;

        setConfirmState({
          isOpen: true,
          title: options.title,
          description: options.description,
          confirmText: options.confirmText || "Confirmar",
          cancelText: options.cancelText || "Cancelar",
          variant: options.variant || "default",
          onConfirm: () => {
            setConfirmState((prev) => ({ ...prev, isOpen: false }));
            resolve(true);
            resolverRef.current = null;
          },
        });
      });
    },
    []
  );

  const handleCancel = useCallback(() => {
    setConfirmState((prev) => ({ ...prev, isOpen: false }));
    if (resolverRef.current) {
      resolverRef.current(false);
      resolverRef.current = null;
    }
  }, []);

  return {
    confirm,
    confirmState,
    handleCancel,
  };
}
