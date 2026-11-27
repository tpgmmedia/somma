"use client";

import { useEffect, useRef } from "react";
import { Topo, type TopoVariant } from "@/lib/motion/topo";

type Props = {
  variant?: TopoVariant;
  seed?: number;
  route?: boolean;
  className?: string;
};

export function TopoCanvas({ variant = "mute", seed = 7, route = false, className }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const topo = new Topo(canvas, variant, seed, route);
    (canvas as HTMLCanvasElement & { __topo?: Topo }).__topo = topo;
    return () => topo.destroy();
  }, [variant, seed, route]);

  return <canvas ref={ref} className={className} aria-hidden="true" data-topo={variant} />;
}
