/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef } from 'react';
import { Maximize2, Minimize2, Minus, X } from 'lucide-react';

export interface AdminWindowInstance {
  id: string;
  tab: string;
  title: string;
  x: number;
  y: number;
  width: number;
  height: number;
  zIndex: number;
  minimized: boolean;
  maximized: boolean;
}

interface AdminFloatingWindowProps {
  win: AdminWindowInstance;
  isFocused: boolean;
  icon?: React.ReactNode;
  containerRef: React.RefObject<HTMLDivElement | null>;
  onFocus: (id: string) => void;
  onMove: (id: string, x: number, y: number) => void;
  onResize: (id: string, width: number, height: number) => void;
  onMinimize: (id: string) => void;
  onToggleMaximize: (id: string) => void;
  onClose: (id: string) => void;
  children: React.ReactNode;
}

export const AdminFloatingWindow: React.FC<AdminFloatingWindowProps> = ({
  win,
  isFocused,
  icon,
  containerRef,
  onFocus,
  onMove,
  onResize,
  onMinimize,
  onToggleMaximize,
  onClose,
  children,
}) => {
  const dragStateRef = useRef<{
    mode: 'drag' | 'resize';
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    origW: number;
    origH: number;
  } | null>(null);

  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      const state = dragStateRef.current;
      if (!state) return;

      const dx = e.clientX - state.startX;
      const dy = e.clientY - state.startY;
      const bounds = containerRef.current?.getBoundingClientRect();
      const maxWidth = bounds ? Math.max(480, bounds.width) : 1600;

      if (state.mode === 'drag') {
        const nextX = Math.max(0, Math.min(maxWidth - 180, Math.round(state.origX + dx)));
        const nextY = Math.max(0, Math.round(state.origY + dy));
        onMove(win.id, nextX, nextY);
      } else {
        const nextW = Math.max(420, Math.min(maxWidth - state.origX, Math.round(state.origW + dx)));
        const nextH = Math.max(320, Math.round(state.origH + dy));
        onResize(win.id, nextW, nextH);
      }
    };

    const handlePointerUp = () => {
      if (dragStateRef.current) {
        dragStateRef.current = null;
      }
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [win.id, containerRef, onMove, onResize]);

  if (win.minimized) return null;

  const startDrag = (e: React.PointerEvent) => {
    if (win.maximized) return;
    if ((e.target as HTMLElement).closest('button')) return;
    e.preventDefault();
    onFocus(win.id);
    dragStateRef.current = {
      mode: 'drag',
      startX: e.clientX,
      startY: e.clientY,
      origX: win.x,
      origY: win.y,
      origW: win.width,
      origH: win.height,
    };
  };

  const startResize = (e: React.PointerEvent) => {
    if (win.maximized) return;
    e.preventDefault();
    e.stopPropagation();
    onFocus(win.id);
    dragStateRef.current = {
      mode: 'resize',
      startX: e.clientX,
      startY: e.clientY,
      origX: win.x,
      origY: win.y,
      origW: win.width,
      origH: win.height,
    };
  };

  return (
    <section
      aria-label={win.title}
      dir="rtl"
      onPointerDown={() => {
        if (!isFocused) onFocus(win.id);
      }}
      className={`bg-slate-100 rounded-2xl flex flex-col overflow-hidden border transition-shadow ${
        isFocused
          ? 'border-orange-400/80 shadow-2xl ring-2 ring-orange-500/15'
          : 'border-slate-300/90 shadow-lg'
      } ${win.maximized ? 'inset-2 absolute' : 'absolute'}`}
      style={
        win.maximized
          ? { zIndex: win.zIndex }
          : {
              left: `${win.x}px`,
              top: `${win.y}px`,
              width: `${win.width}px`,
              height: `${win.height}px`,
              maxWidth: 'calc(100% - 16px)',
              zIndex: win.zIndex,
            }
      }
    >
      {/* Window Titlebar (Drag Handle) */}
      <div
        onPointerDown={startDrag}
        onDoubleClick={() => onToggleMaximize(win.id)}
        className={`px-3.5 py-2.5 flex items-center justify-between gap-2 select-none shrink-0 ${
          win.maximized ? 'cursor-default' : 'cursor-grab active:cursor-grabbing'
        } ${
          isFocused ? 'bg-slate-950 text-white' : 'bg-slate-800 text-slate-200'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0">
          {icon && <span className="text-orange-400 shrink-0">{icon}</span>}
          <h2 className="text-xs font-extrabold truncate">{win.title}</h2>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => onMinimize(win.id)}
            title="کوچک‌سازی پنجره"
            aria-label="کوچک‌سازی پنجره"
            className="w-6 h-6 rounded-lg bg-white/10 hover:bg-white/20 text-slate-200 flex items-center justify-center border-none cursor-pointer transition-colors"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onToggleMaximize(win.id)}
            title={win.maximized ? 'بازگردانی اندازه' : 'بزرگ‌نمایی در پنل'}
            aria-label={win.maximized ? 'بازگردانی اندازه' : 'بزرگ‌نمایی در پنل'}
            className="w-6 h-6 rounded-lg bg-white/10 hover:bg-white/20 text-slate-200 flex items-center justify-center border-none cursor-pointer transition-colors"
          >
            {win.maximized ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={() => onClose(win.id)}
            title="بستن پنجره"
            aria-label="بستن پنجره"
            className="w-6 h-6 rounded-lg bg-red-500/20 hover:bg-red-600 text-red-200 hover:text-white flex items-center justify-center border-none cursor-pointer transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Scrollable Window Body */}
      <div className="flex-1 overflow-y-auto p-4 md:p-5">
        {children}
      </div>

      {/* Corner Resize Handle */}
      {!win.maximized && (
        <div
          onPointerDown={startResize}
          title="تغییر اندازه پنجره"
          className="absolute bottom-0 right-0 w-4 h-4 cursor-nwse-resize z-20 flex items-end justify-end p-0.5 text-slate-400 hover:text-orange-600 select-none"
        >
          <svg viewBox="0 0 12 12" className="w-3 h-3 fill-current" aria-hidden="true">
            <path d="M11 11H8.5V9.5H9.5V8.5H11V11ZM11 6.5H9.5V5H11V6.5ZM6.5 11H5V9.5H6.5V11Z" />
          </svg>
        </div>
      )}
    </section>
  );
};
