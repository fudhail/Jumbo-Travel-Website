import { useEffect, useRef, useState } from "react";

type Options = { title: string; message: string; confirmLabel: string; cancelLabel?: string };
export function useConfirmation() {
  const [options, setOptions] = useState<Options | null>(null);
  const pending = useRef<((value: boolean) => void) | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLElement | null>(null);
  function settle(value: boolean) {
    const resolve = pending.current;
    if (!resolve) return;
    pending.current = null;
    dialog.current?.close();
    setOptions(null);
    trigger.current?.focus();
    resolve(value);
  }
  useEffect(() => {
    if (options && !dialog.current?.open) dialog.current?.showModal();
  }, [options]);
  useEffect(() => () => { pending.current?.(false); pending.current = null; }, []);
  function confirm(next: Options) {
    if (pending.current) return Promise.resolve(false);
    trigger.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    return new Promise<boolean>(resolve => { pending.current = resolve; setOptions(next); });
  }
  const confirmationDialog = <dialog ref={dialog} className="confirmation-dialog" aria-labelledby="confirmation-title" aria-describedby="confirmation-message"
    onCancel={event => { event.preventDefault(); settle(false); }} onClose={() => settle(false)}>
    {options && <><h2 id="confirmation-title">{options.title}</h2><p id="confirmation-message">{options.message}</p>
      <div className="confirmation-actions"><button type="button" className="secondary-btn" autoFocus onClick={() => settle(false)}>{options.cancelLabel || "Cancel"}</button>
      <button type="button" className="primary" onClick={() => settle(true)}>{options.confirmLabel}</button></div></>}
  </dialog>;
  return { confirm, confirmationDialog };
}
