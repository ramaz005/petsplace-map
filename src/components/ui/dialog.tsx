import { X } from 'lucide-react'
import { useEffect, useId, useRef, type ReactNode } from 'react'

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
  const titleId = useId()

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
      aria-labelledby={titleId}
      className="m-auto w-[min(540px,calc(100vw-24px))] rounded-xl border-0 bg-surface p-0 text-ink shadow-3 open:animate-pop"
    >
      <div className="flex max-h-[min(88dvh,780px)] flex-col">
        <header className="flex items-start gap-4 px-6 pt-6 pb-2">
          <div className="min-w-0 flex-1">
            <h2 id={titleId} className="text-[22px] font-semibold tracking-[-0.02em]">
              {title}
            </h2>
            {description && (
              <p className="mt-1 text-[14px] leading-snug text-ink-2 text-pretty">{description}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть"
            className="press grid size-9 shrink-0 place-items-center rounded-full bg-surface-2 text-ink-2 hover:text-ink"
          >
            <X size={18} strokeWidth={1.75} aria-hidden />
          </button>
        </header>
        <div className="overflow-y-auto px-6 pt-4 pb-6">{children}</div>
      </div>
    </dialog>
  )
}
