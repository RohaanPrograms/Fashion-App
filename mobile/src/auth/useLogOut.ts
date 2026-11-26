// Log out, for everyone. A saved account logs out at once (it can log back
// in). A guest is warned first: a guest has no email or password, so once it
// logs out its likes and sets can't be brought back. Either way the visitor
// lands on the welcome screen.
import { useRouter } from "expo-router";
import { useCallback } from "react";

import { useConfirm } from "../ui/dialog/ConfirmProvider";
import { useAuth } from "./AuthContext";

export function useLogOut(): () => Promise<void> {
  const { user, signOut } = useAuth();
  const confirm = useConfirm();
  const router = useRouter();

  return useCallback(async () => {
    if (user?.is_anonymous) {
      const ok = await confirm({
        title: "Log out of this guest?",
        message:
          "Guests have no email or password, so your likes and sets can't be brought back. To keep them, save your wardrobe with an email first.",
        confirmLabel: "Log out anyway",
        cancelLabel: "Keep them",
        tone: "danger",
      });
      if (!ok) return;
    }
    await signOut();
    router.replace("/welcome");
  }, [user, signOut, confirm, router]);
}
