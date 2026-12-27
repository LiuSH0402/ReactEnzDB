"use client";

import { useEffect } from "react";

export function SearchResultsJump({ targetId = "search-results", queryKey = "" }: { targetId?: string; queryKey?: string }) {
  useEffect(() => {
    let second = 0;
    const first = requestAnimationFrame(() => {
      second = requestAnimationFrame(() => {
        const target = document.getElementById(targetId);
        if (!target) return;
        const header = document.querySelector(".reactenz-site-header")?.getBoundingClientRect().height ?? 76;
        window.scrollTo({ top: Math.max(0, window.scrollY + target.getBoundingClientRect().top - header - 16), behavior: "instant" });
        if (targetId === "search-validation") target.focus({ preventScroll: true });
      });
    });
    return () => { cancelAnimationFrame(first); cancelAnimationFrame(second); };
  }, [targetId, queryKey]);

  return <span data-search-results-jump="" hidden />;
}
