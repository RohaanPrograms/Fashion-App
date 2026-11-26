// "Are you sure?" as one line of code: any screen can ask
//   const confirm = useConfirm();
//   if (await confirm({ title: "Start over?", message: "…", confirmLabel: "Start over", tone: "danger" })) { … }
// and get true (confirmed) or false (Cancel, Escape, tapping outside). One
// dialog for the whole app lives here, so screens don't each draw their own.
// `await` waits for the answer: confirm() returns a promise, a value that
// arrives later.
import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react";
import { StyleSheet, Text } from "react-native";

import { typography } from "../../theme";
import { Button } from "../Button";
import { Dialog } from "./Dialog";

export type ConfirmOptions = {
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  tone?: "danger" | "default"; // danger: a red confirm button
};

type Confirm = (options: ConfirmOptions) => Promise<boolean>;

const ConfirmContext = createContext<Confirm | null>(null);

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  // Kept after closing, so the words don't vanish while the dialog fades out.
  const [shown, setShown] = useState<ConfirmOptions | null>(null);
  const resolver = useRef<((ok: boolean) => void) | null>(null);

  const confirm = useCallback<Confirm>(
    (options) =>
      new Promise<boolean>((resolve) => {
        resolver.current?.(false); // a newer question replaces an unanswered one
        resolver.current = resolve;
        setShown(options);
        setOpen(true);
      }),
    []
  );

  function answer(ok: boolean) {
    resolver.current?.(ok);
    resolver.current = null;
    setOpen(false);
  }

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      <Dialog
        visible={open}
        onRequestClose={() => answer(false)}
        title={shown?.title ?? ""}
        footer={
          <>
            <Button label={shown?.cancelLabel ?? "Cancel"} variant="secondary" onPress={() => answer(false)} />
            <Button
              label={shown?.confirmLabel ?? "OK"}
              variant={shown?.tone === "danger" ? "danger" : "primary"}
              onPress={() => answer(true)}
            />
          </>
        }
      >
        <Text style={s.message}>{shown?.message}</Text>
      </Dialog>
    </ConfirmContext.Provider>
  );
}

export function useConfirm(): Confirm {
  const confirm = useContext(ConfirmContext);
  if (!confirm) throw new Error("useConfirm must be used inside <ConfirmProvider>");
  return confirm;
}

const s = StyleSheet.create({
  message: { ...typography.body, color: typography.meta.color },
});
