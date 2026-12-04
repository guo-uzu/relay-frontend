import { useEffect, useRef } from 'react'

export function ConfirmDialog({ open, title, message, confirmLabel, cancelLabel, pending = false, onConfirm, onClose }: { open: boolean; title: string; message: string; confirmLabel: string; cancelLabel: string; pending?: boolean; onConfirm: () => void; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])
  return (
    <dialog className="rl-dialog" ref={ref} aria-labelledby="confirm-title" onClose={onClose} onClick={(e) => e.target === ref.current && onClose()}>
      <form method="dialog" onSubmit={(e) => { e.preventDefault(); onConfirm() }}>
        <header><h2 id="confirm-title">{title}</h2><p>{message}</p></header>
        <div />
        <footer>
          <button type="button" className="rl-btn" onClick={onClose}>{cancelLabel}</button>
          <button type="submit" className="rl-btn rl-btn-danger" disabled={pending} autoFocus>{confirmLabel}</button>
        </footer>
      </form>
    </dialog>
  )
}
