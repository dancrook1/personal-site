import type { Metadata } from "next";

import { WarpLab } from "./warp-lab";

export const metadata: Metadata = { title: "Camo warp lab" };

export default function WarpLabPage() {
  return <WarpLab />;
}
