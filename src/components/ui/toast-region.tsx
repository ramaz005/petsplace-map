import { CircleCheck, Info, Siren, X } from 'lucide-react'
import { useEffect } from 'react'
import { useMapStore, type Toast } from '@/store/map-store'

const TOAST_TTL_MS = 4500

function ToastItem({ toast }: { toast: Toast }) {
  const dismiss = useMapStore((s) => s.dismissToast)

  useEffect(() => {
    const timer = window.setTimeout(() => dismiss(toast.id), TOAST_TTL_MS)
    return () => window.clearTimeout(timer)
  }, [dismiss, toast.id])

  const Icon = toast.tone === 'sos' ? Siren : toast.tone === 'info' ? Info : CircleCheck
  const iconColor =
    toast.tone === 'sos'
      ? 'text-[oklch(72%_0.17_20)]'
      : toast.tone === 'info'
        ? 'text-[oklch(75%_0.1_250)]'
        : 'text-brand'

  return (
    <div
      role="status"
      className="pointer-events-auto flex w-full items-start gap-3 rounded-lg bg-[oklch(22%_0.012_130)] px-4 py-3 text-white shadow-3 ring-1 ring-white/10"
    >
      <Icon size={20} strokeWidth={1.9} className={`mt-0.5 shrink-0 ${iconColor}`} aria-hidden />
      <div className="min-w-0 flex-1">
        <p className="text-[15px] font-semibold">{toast.title}</p>
        {toast.description && (
          <p className="mt-0.5 text-[13px] text-white/65">{toast.description}</p>
        )}
      </div>
      <button
        type="button"
        onClick={() => dismiss(toast.id)}
        aria-label="Скрыть уведомление"
        className="text-white/50 transition-colors hover:text-white"
      >
        <X size={16} strokeWidth={1.75} aria-hidden />
      </button>
    </div>
  )
}

/** Тосты сверху: на телефоне над шапкой, на десктопе — по центру карты, правее панели */
export function ToastRegion() {
  const toasts = useMapStore((s) => s.toasts)
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed top-3 left-1/2 z-50 flex w-[min(420px,calc(100vw-24px))] -translate-x-1/2 flex-col gap-2 lg:top-5 lg:left-[calc(50%+216px)]"
    >
      {toasts.map((toast) => (
        <div key={toast.id} className="animate-toast-in">
          <ToastItem toast={toast} />
        </div>
      ))}
    </div>
  )
}
