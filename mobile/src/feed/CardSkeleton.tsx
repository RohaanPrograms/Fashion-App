// The feed's loading placeholder: the card's exact shape (photo, type/price
// line, name) in soft pulsing grey, so the screen doesn't jump when the real
// card arrives. Shown only for loads that last over 200 ms.
import { StyleSheet, View } from "react-native";

import { radius, space } from "../theme";
import { Skeleton } from "../ui/Skeleton";
import { INFO_BLOCK, INFO_GAP, cardPhotoSize } from "./cardLayout";

export function CardSkeleton({ space: area }: { space: { width: number; height: number } }) {
  const photo = cardPhotoSize(area);
  if (photo.height <= 0) return null;
  return (
    <View style={{ width: photo.width }} role="progressbar" aria-busy aria-label="Loading cards">
      <Skeleton width={photo.width} height={photo.height} radius={radius.lg} />
      <View style={s.info}>
        <View style={s.row}>
          <Skeleton width={110} height={11} />
          <Skeleton width={52} height={14} />
        </View>
        <Skeleton width={Math.min(240, photo.width * 0.7)} height={20} style={{ marginTop: space.sm }} />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  info: { marginTop: INFO_GAP, height: INFO_BLOCK },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", height: 22 },
});
