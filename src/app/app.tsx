import { ToastRegion } from '@/components/ui/toast-region'
import { useMediaQuery } from '@/lib/use-media-query'
import { DesktopLayout } from './desktop-layout'
import { MobileLayout } from './mobile-layout'
import { AppDialogs } from './panel-content'

export function App() {
  const isDesktop = useMediaQuery('(min-width: 1024px)')
  return (
    <>
      {isDesktop ? <DesktopLayout /> : <MobileLayout />}
      <AppDialogs />
      <ToastRegion />
    </>
  )
}
