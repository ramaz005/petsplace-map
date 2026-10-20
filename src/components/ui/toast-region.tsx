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
    toast.tone === 'sos' ? 'text-sos' : toast.tone === 'info' ? 'text-cat-clinic' : 'text-brand'

  return (
    <div
      role="status"
      className="pointer-events-auto flex w-full items-start gap-3 rounded-2xl bg-ink px-4 py-3 text-white shadow-float"
    >
      <Icon size={20} className={`mt-0.5 shrink-0 ${iconColor}`} aria-hidden />
      <div className="min-w-0 flex-1">
        <p className="text-[15px] font-semibold">{toast.title}</p>
        {toast.description && (
          <p className="mt-0.5 text-[13px] text-white/70">{toast.description}</p>
        )}
      </div>
      <button
        type="button"
        onClick={() => dismiss(toast.id)}
        aria-label="Скрыть уведомление"
        className="text-white/60 hover:text-white"
      >
        <X size={16} aria-hidden />
      </button>
    </div>
  )
}

export function ToastRegion() {
  const toasts = useMapStore((s) => s.toasts)
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed top-3 left-1/2 z-50 flex w-[min(420px,calc(100vw-24px))] -translate-x-1/2 flex-col gap-2 lg:top-auto lg:bottom-6 lg:left-[calc(50%+200px)]"
    >
      {toasts.map((toast) => (
        <div key={toast.id} className="animate-toast-in">
          <ToastItem toast={toast} />
        </div>
      ))}
    </div>
  )
}
