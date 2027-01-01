"use client";

import { useEffect, useSyncExternalStore, type RefObject } from "react";
import { useReactFlow } from "@xyflow/react";

const media = "(max-width: 800px), (max-width: 1024px) and (max-height: 500px)";
export function canvasPadding(compact: boolean) {
  if (!compact) return 0.23;
  return {
    x: "22px",
    top: "30px",
    bottom: window.innerHeight < 500 ? "68px" : "133px",
  } as const;
}
function listen(change: () => void) {
  const query = window.matchMedia(media);
  query.addEventListener("change", change);
  return () => query.removeEventListener("change", change);
}

export function useMobileCanvas(wrapper: RefObject<HTMLDivElement | null>) {
  const compact = useSyncExternalStore(
    listen,
    () => window.matchMedia(media).matches,
    () => false,
  );
  const flow = useReactFlow();
  useEffect(() => {
    const shell = wrapper.current?.closest<HTMLElement>(".studio");
    const viewport = window.visualViewport;
    if (!shell || !viewport || !compact) return;
    function measure() {
      if (!viewport || !shell || viewport.scale !== 1) return;
      shell.style.setProperty("--visible-height", viewport.height + "px");
      shell.style.setProperty("--visible-top", viewport.offsetTop + "px");
    }
    measure();
    viewport.addEventListener("resize", measure);
    viewport.addEventListener("scroll", measure);
    return () => {
      viewport.removeEventListener("resize", measure);
      viewport.removeEventListener("scroll", measure);
      shell.style.removeProperty("--visible-height");
      shell.style.removeProperty("--visible-top");
    };
  }, [wrapper, compact]);

  useEffect(() => {
    let width = window.innerWidth;
    let timer: ReturnType<typeof setTimeout>;
    function resize() {
      if (window.innerWidth === width) return;
      width = window.innerWidth;
      clearTimeout(timer);
      timer = setTimeout(
        () =>
          flow.fitView({
            padding: canvasPadding(window.matchMedia(media).matches),
            maxZoom: 1,
          }),
        200,
      );
    }
    window.addEventListener("resize", resize);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("resize", resize);
    };
  }, [flow]);
  return compact;
}
