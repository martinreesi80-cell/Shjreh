"use client";
import { useEffect, useRef, type ReactNode, type ButtonHTMLAttributes } from "react";
import { X, UserRound, Check, AlertTriangle, LoaderCircle } from "lucide-react";
import type { Person } from "@/lib/types";
import { fullName, initials } from "@/lib/types";

export function BrandMark({ small = false }: { small?: boolean }) {
  return <svg width={small ? 30 : 43} height={small ? 30 : 43} viewBox="0 0 48 48" fill="none" aria-hidden="true"><path d="M24 39V20M24 30L12 21M24 26L36 16" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"/><circle cx="24" cy="12" r="6" fill="currentColor"/><circle cx="11" cy="18" r="5" fill="currentColor" opacity=".65"/><circle cx="37" cy="13" r="5" fill="currentColor" opacity=".65"/><path d="M15 40c5-3 13-3 18 0" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"/><path d="M24 5c0-3 3-4 4-3-1 3-2 4-4 3ZM8 14c-4 0-5-2-4-4 3 0 5 1 4 4ZM39 9c1-4 3-5 5-3-1 3-2 4-5 3Z" fill="currentColor"/></svg>;
}
export function Avatar({ person, size = "md", className = "" }: { person: Person; size?: "sm" | "md" | "lg" | "xl"; className?: string }) {
  return <span className={`avatar avatar-${size} ${person.gender === "female" ? "avatar-female" : ""} ${className}`}>{person.photoId ? <img src={`/api/media/${person.photoId}`} alt={fullName(person)} /> : <span>{initials(person)}</span>}</span>;
}
export function IconButton({ children, label, className = "", ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return <button type="button" className={`icon-button ${className}`} aria-label={label} title={label} {...props}>{children}</button>;
}
export function Modal({ title, subtitle, children, onClose, wide = false, className = "" }: { title: string; subtitle?: string; children: ReactNode; onClose: () => void; wide?: boolean; className?: string }) {
  const ref = useRef<HTMLDivElement>(null), closeRef = useRef(onClose); closeRef.current = onClose;
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow; document.body.style.overflow = "hidden";
    const timer = setTimeout(() => ref.current?.querySelector<HTMLElement>("input, select, textarea, button")?.focus(), 70);
    const key = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeRef.current();
      if (event.key === "Tab") {
        const elements = ref.current?.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex="0"]');
        if (!elements?.length) return;
        const first = elements[0], last = elements[elements.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener("keydown", key);
    return () => { clearTimeout(timer); document.body.style.overflow = overflow; document.removeEventListener("keydown", key); previous?.focus(); };
  }, []);
  return <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}><div ref={ref} className={`modal ${wide ? "modal-wide" : ""} ${className}`} role="dialog" aria-modal="true" aria-label={title}><div className="modal-heading"><div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div><IconButton label="بستن پنجره" onClick={onClose}><X size={20} /></IconButton></div>{children}</div></div>;
}
export function EmptyState({ title, description, action, compact = false }: { title: string; description: string; action?: ReactNode; compact?: boolean }) {
  return <div className={`empty-state ${compact ? "compact" : ""}`}><TreeIllustration /><div className="empty-copy"><h2>{title}</h2><p>{description}</p>{action}</div></div>;
}
export function Toast({ message, error, onClose }: { message: string; error?: boolean; onClose: () => void }) {
  useEffect(() => { const timer = setTimeout(onClose, error ? 6500 : 4000); return () => clearTimeout(timer); }, [message, error, onClose]);
  return <div className={`toast ${error ? "toast-error" : ""}`} role={error ? "alert" : "status"}>{error ? <AlertTriangle size={20} /> : <span className="toast-check"><Check size={15} /></span>}<span>{message}</span><IconButton label="بستن پیام" onClick={onClose}><X size={16} /></IconButton></div>;
}
export function Loading({ text = "در حال ذخیره‌سازی…" }: { text?: string }) { return <span className="loading"><LoaderCircle className="spin" size={18} />{text}</span>; }
export function TreeIllustration() {
  return <svg className="tree-illustration" viewBox="0 0 440 265" fill="none" role="img" aria-label="تصویر یک درخت خانوادگی در حال رشد"><defs><linearGradient id="tree-halo" x1="220" y1="30" x2="220" y2="260" gradientUnits="userSpaceOnUse"><stop stopColor="#edf2e8"/><stop offset="1" stopColor="#f8faf5"/></linearGradient><filter id="node-shadow" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="5" stdDeviation="7" floodColor="#315b40" floodOpacity=".08"/></filter></defs><ellipse cx="220" cy="145" rx="151" ry="114" fill="url(#tree-halo)"/><ellipse cx="220" cy="145" rx="179" ry="128" stroke="#e9eee5" strokeDasharray="3 7"/><path d="M220 181V127M220 127L126 88M220 127L314 88M220 127V58M126 88L161 165M314 88L279 165" stroke="#8ea68a" strokeWidth="2" strokeLinecap="round"/><path d="M220 184v-22" stroke="#6e8b67" strokeWidth="5" strokeLinecap="round"/><path d="M219 195c-12-2-20 0-25 7m27-10c13-2 20 0 25 7" stroke="#c6d3bd" strokeWidth="2" strokeLinecap="round"/><g filter="url(#node-shadow)"><rect x="183" y="20" width="74" height="69" rx="22" fill="white" stroke="#e2e9dc"/><circle cx="220" cy="44" r="10" fill="#c5b194"/><path d="M203 73c0-14 8-20 17-20s17 6 17 20" fill="#a6b298"/><rect x="88" y="51" width="76" height="71" rx="22" fill="white" stroke="#e2e9dc"/><circle cx="126" cy="77" r="10" fill="#d4b9a8"/><path d="M110 105c0-14 7-21 16-21s16 7 16 21" fill="#b8c3a8"/><rect x="276" y="51" width="76" height="71" rx="22" fill="white" stroke="#e2e9dc"/><circle cx="314" cy="77" r="10" fill="#c6b49b"/><path d="M298 105c0-14 7-21 16-21s16 7 16 21" fill="#a5b5c0"/><rect x="123" y="144" width="76" height="71" rx="22" fill="white" stroke="#e2e9dc"/><circle cx="161" cy="170" r="10" fill="#d1b39e"/><path d="M145 198c0-14 7-21 16-21s16 7 16 21" fill="#b8b0c3"/><rect x="241" y="144" width="76" height="71" rx="22" fill="white" stroke="#e2e9dc"/><circle cx="279" cy="170" r="10" fill="#d0b8a4"/><path d="M263 198c0-14 7-21 16-21s16 7 16 21" fill="#9dad8d"/></g><path d="M220 110c-6-8-16 0 0 10 16-10 6-18 0-10Z" fill="#8da780"/><g stroke="#8ea17c" strokeWidth="1.5" strokeLinecap="round"><path d="M61 205c10-18 14-34 10-53M72 181c-11-1-17-6-18-14 10 0 16 5 18 14ZM75 168c10-3 15-9 13-17-10 3-15 9-13 17ZM366 124c-4-14-4-26 1-40M365 103c-10-4-14-10-11-17 9 3 13 9 11 17ZM365 114c10-1 15-7 14-14-9 1-14 6-14 14Z"/></g><circle cx="98" cy="36" r="4" fill="#d3dec9"/><circle cx="376" cy="177" r="5" fill="#d3dec9"/><circle cx="235" cy="238" r="3" fill="#c0cfb7"/><circle cx="49" cy="116" r="2.5" fill="#c0cfb7"/><path d="M353 37v10m-5-5h10M104 227v8m-4-4h8" stroke="#b8c8ac" strokeWidth="1.5" strokeLinecap="round"/><path d="M172 37c4-8 10-12 18-12-1 9-7 14-18 12Z" fill="#d4dfc8"/><path d="M282 229c-5-8-11-11-18-9 2 8 8 12 18 9Z" fill="#d4dfc8"/></svg>;
}
export function BotanicalSprig() {
  return <svg viewBox="0 0 180 120" fill="none" aria-hidden="true"><path d="M93 116c0-34 7-58 24-92M96 86C77 71 63 57 53 32M101 68c21-5 37-18 49-34" stroke="#a2b595" strokeWidth="1.7"/><path d="M113 34c-4-18 1-28 12-31 4 15-1 25-12 31ZM105 58c-12-14-13-25-6-35 12 12 14 23 6 35ZM103 76c13-16 26-22 39-16-9 15-21 21-39 16ZM89 77C73 78 62 72 60 60c16-1 26 4 29 17ZM67 54C51 52 43 44 43 32c16 1 23 9 24 22ZM126 53c3-16 11-24 23-22-2 14-10 22-23 22ZM96 102c-18-2-29-10-29-22 17 1 28 8 29 22Z" fill="#b9c9ac" opacity=".7"/></svg>;
}
export function PersonIcon() { return <UserRound size={20} />; }
