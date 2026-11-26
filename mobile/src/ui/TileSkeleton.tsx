// A loading placeholder in the shape of a ProductTile: the 2:3 photo, then a
// line for the name and a shorter one for type · price.
import { View } from "react-native";

import { radius } from "../theme";
import { Skeleton } from "./Skeleton";

export function TileSkeleton({ width }: { width: number }) {
  return (
    <View style={{ width }} aria-hidden>
      <Skeleton width={width} height={Math.round(width * 1.5)} radius={radius.md} />
      <Skeleton width={Math.round(width * 0.8)} height={12} style={{ marginTop: 8 }} />
      <Skeleton width={Math.round(width * 0.5)} height={10} style={{ marginTop: 6 }} />
    </View>
  );
}
