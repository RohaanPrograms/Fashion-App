// "Start over", shared by the Wardrobe's menu and the feed's "You've seen
// everything" screen: asks first (it can't be undone), then deletes every
// swipe on the server, tells the feed to begin again from best-sellers, and
// says it's done. Resolves true if it went ahead and worked.
import { useCallback } from "react";

import { api } from "../api/client";
import { friendlyError } from "../api/errors";
import { useAuth } from "../auth/AuthContext";
import { clearNewLikes } from "../feed/newLikes";
import { bumpFeedReset } from "../feed/resetSignal";
import { useConfirm } from "../ui/dialog/ConfirmProvider";
import { useToast } from "../ui/toast/ToastProvider";

export function useStartOver(): () => Promise<boolean> {
  const { getValidToken } = useAuth();
  const confirm = useConfirm();
  const toast = useToast();

  return useCallback(async () => {
    const ok = await confirm({
      title: "Start over?",
      message:
        "This clears every like and dislike and empties your wardrobe; the feed goes back to best-sellers. Saved sets stay.",
      confirmLabel: "Start over",
      tone: "danger",
    });
    if (!ok) return false;
    try {
      const token = await getValidToken();
      await api.startOver(token);
      bumpFeedReset(); // the Feed tab starts again
      clearNewLikes();
      toast.show({ kind: "success", message: "Started over. Your feed is back to best-sellers." });
      return true;
    } catch (err) {
      toast.show({ kind: "error", message: `Couldn't start over. ${friendlyError(err, "Try again.")}` });
      return false;
    }
  }, [confirm, getValidToken, toast]);
}
