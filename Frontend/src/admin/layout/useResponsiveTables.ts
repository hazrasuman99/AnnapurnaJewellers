import { useCallback, useEffect, useRef } from "react";

/**
 * Makes every <table> inside the admin main area phone-friendly without touching each page:
 * marks it `.rt` and copies each column heading onto its cells as `data-label`.
 * design/responsive-table.css then shows each row as a labelled card below md.
 * Opt out per table with className="no-cards" (e.g. small 2–3 column grids).
 */
function label(root: HTMLElement) {
  root.querySelectorAll<HTMLTableElement>("table:not(.no-cards)").forEach((table) => {
    const heads = [...table.querySelectorAll("thead tr:last-child th, thead tr:last-child td")];
    if (heads.length === 0) return;
    // Expand colspans so heading positions match cell positions
    const names: string[] = [];
    heads.forEach((h) => {
      const span = (h as HTMLTableCellElement).colSpan || 1;
      for (let i = 0; i < span; i++) names.push((h.textContent ?? "").trim());
    });
    table.classList.add("rt");
    table.querySelectorAll("tbody tr").forEach((tr) => {
      let col = 0;
      [...tr.children].forEach((cell) => {
        const name = names[col] ?? "";
        if (cell.getAttribute("data-label") !== name) cell.setAttribute("data-label", name);
        col += (cell as HTMLTableCellElement).colSpan || 1;
      });
    });
  });
}

export function useResponsiveTables(routeKey: string) {
  const el = useRef<HTMLElement | null>(null);
  const observer = useRef<MutationObserver | null>(null);

  const ref = useCallback((node: HTMLElement | null) => {
    observer.current?.disconnect();
    el.current = node;
    if (!node) return;
    let queued = false;
    observer.current = new MutationObserver(() => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => { queued = false; label(node); });
    });
    observer.current.observe(node, { childList: true, subtree: true });
    label(node);
  }, []);

  useEffect(() => { if (el.current) label(el.current); }, [routeKey]);
  useEffect(() => () => observer.current?.disconnect(), []);

  return ref;
}
