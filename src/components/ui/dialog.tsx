import { X } from 'lucide-react'
import { useEffect, useRef, type ReactNode } from 'react'

interface DialogProps {
  open: boolean
  title: string
  description?: string
  onClose: () => void
  children: ReactNode
}

/**
 * Нативный <dialog>: фокус-ловушка, Esc и затемнение фона браузер даёт сам,
 * без лишних зависимостей.
 */
export function Dialog({ open, title, description, onClose, children }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-labelledby="dialog-title"
      className="m-auto w-[min(560px,calc(100vw-24px))] rounded-3xl border-0 bg-surface p-0 text-ink shadow-float"
    >
      <div className="flex max-h-[min(86dvh,760px)] flex-col">
        <header className="flex items-start gap-4 border-b border-line px-6 pt-6 pb-4">
          <div className="min-w-0 flex-1">
            <h2 id="dialog-title" className="font-display text-[22px] font-semibold tracking-tight">
              {title}
            </h2>
            {description && <p className="mt-1 text-[14px] text-grey">{description}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть"
            className="grid size-9 place-items-center rounded-full bg-paper text-ink-soft hover:bg-line"
          >
            <X size={18} aria-hidden />
          </button>
        </header>
        <div className="overflow-y-auto px-6 py-5">{children}</div>
      </div>
    </dialog>
  )
}
