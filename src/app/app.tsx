import { useEffect } from 'react'
import { ToastRegion } from '@/components/ui/toast-region'
import { useMediaQuery } from '@/lib/use-media-query'
import { useMapStore } from '@/store/map-store'
import { DesktopLayout } from './desktop-layout'
import { MobileLayout } from './mobile-layout'
import { AppDialogs } from './panel-content'

export function App() {
  const isDesktop = useMediaQuery('(min-width: 1024px)')
  const theme = useMapStore((s) => s.theme)

  // Тема живёт на <html>: от неё зависят токены, системные контролы и полосы прокрутки
  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', theme === 'dark' ? '#161814' : '#f8f7f3')
  }, [theme])

  return (
    <>
      {isDesktop ? <DesktopLayout /> : <MobileLayout />}
      <AppDialogs />
      <ToastRegion />
    </>
  )
}
