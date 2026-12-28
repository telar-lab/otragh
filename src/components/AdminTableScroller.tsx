import { useCallback, useEffect, useRef, type ReactNode } from 'react';

interface AdminTableScrollerProps {
  ariaLabel: string;
  children: ReactNode;
}

/**
 * Scroll region for wide admin tables.
 *
 * Vertical scrolling and the sticky header stay inside the table region.
 * Horizontal scrolling is exposed as a native scrollbar above the table,
 * directly under the section filters, so operators do not have to scroll to
 * the bottom of a long table to reach it. The top bar mirrors the region's
 * horizontal scroll position in both directions.
 */
export function AdminTableScroller({ ariaLabel, children }: AdminTableScrollerProps) {
  const topRef = useRef<HTMLDivElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const spacerRef = useRef<HTMLDivElement>(null);

  const syncWidth = useCallback(() => {
    const scroller = scrollerRef.current;
    const spacer = spacerRef.current;
    if (!scroller || !spacer) return;
    const nextWidth = `${scroller.scrollWidth}px`;
    if (spacer.style.width !== nextWidth) {
      spacer.style.width = nextWidth;
    }
  }, []);

  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    syncWidth();

    const table = scroller.firstElementChild;
    const observer = new ResizeObserver(syncWidth);
    observer.observe(scroller);
    if (table) observer.observe(table);
    window.addEventListener('resize', syncWidth);

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', syncWidth);
    };
  }, [syncWidth]);

  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;

    // CSS overscroll-behavior is the first guard. Some engines still hand a
    // boundary wheel to the page, so cancel vertical wheel events at the top
    // or bottom edge with a non-passive listener as a safety net.
    const keepVerticalWheelInside = (event: WheelEvent) => {
      if (event.ctrlKey || event.deltaY === 0 || Math.abs(event.deltaY) < Math.abs(event.deltaX)) return;
      const maxScroll = scroller.scrollHeight - scroller.clientHeight;
      if (maxScroll <= 0) return;
      const atTop = scroller.scrollTop <= 1;
      const atBottom = scroller.scrollTop >= maxScroll - 1;
      if ((event.deltaY < 0 && atTop) || (event.deltaY > 0 && atBottom)) {
        event.preventDefault();
      }
    };

    scroller.addEventListener('wheel', keepVerticalWheelInside, { passive: false });
    return () => scroller.removeEventListener('wheel', keepVerticalWheelInside);
  }, []);

  const handleTopScroll = () => {
    const top = topRef.current;
    const scroller = scrollerRef.current;
    if (!top || !scroller) return;
    if (scroller.scrollLeft !== top.scrollLeft) {
      scroller.scrollLeft = top.scrollLeft;
    }
  };

  const handleScrollerScroll = () => {
    const top = topRef.current;
    const scroller = scrollerRef.current;
    if (!top || !scroller) return;
    if (top.scrollLeft !== scroller.scrollLeft) {
      top.scrollLeft = scroller.scrollLeft;
    }
  };

  return (
    <div className="admin-table-scroll-shell">
      <div
        ref={topRef}
        className="admin-table-top-scroll"
        aria-hidden="true"
        onScroll={handleTopScroll}
      >
        <div ref={spacerRef} className="admin-table-top-scroll-spacer" />
      </div>
      <div
        ref={scrollerRef}
        className="admin-data-table-scroll"
        role="region"
        aria-label={ariaLabel}
        tabIndex={0}
        onScroll={handleScrollerScroll}
      >
        {children}
      </div>
    </div>
  );
}
