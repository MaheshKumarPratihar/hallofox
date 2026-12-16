import { useLayoutEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";

export default function Dialog({
  title,
  close,
  children,
  className = "settings",
}: {
  title: string;
  close: () => void;
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  // Close while the element is still mounted so focus returns to its opener.
  useLayoutEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      className={className}
      aria-labelledby="modal-heading"
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      <div className="section-title">
        <h2 id="modal-heading">{title}</h2>
        <button className="plain" aria-label="Close" onClick={close}>
          <X size={23} />
        </button>
      </div>
      {children}
    </dialog>
  );
}
