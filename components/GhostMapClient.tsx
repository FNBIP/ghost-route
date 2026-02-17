"use client";

import dynamic from "next/dynamic";

const GhostMap = dynamic(() => import("@/components/GhostMap"), { ssr: false });

export default function GhostMapClient() {
  return <GhostMap />;
}
