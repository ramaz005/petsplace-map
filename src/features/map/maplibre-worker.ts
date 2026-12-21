import { setWorkerUrl } from 'maplibre-gl'

let ready: Promise<void> | null = null

/** Хвост ES-модуля воркера MapLibre: «export{X as default};» и ссылка на source map */
const ESM_EXPORT_TAIL =
  /export\s*\{\s*[\w$]+\s+as\s+default\s*\}\s*;?\s*(\/\/# sourceMappingURL=\S*)?\s*$/

/**
 * MapLibre 6 грузит web worker отдельным файлом рядом с собой.
 * После сборки Vite этот путь теряется, поэтому указываем его явно:
 * - обычная сборка (Vercel, любой хостинг): воркер — отдельный файл по ?url;
 * - демо одним HTML-файлом: файл открывают двойным кликом (file://), а модульные
 *   воркеры из Blob там не грузятся. Поэтому превращаем воркер в классический скрипт
 *   и помечаем URL суффиксом .cjs — по нему MapLibre запускает классический воркер.
 */
export function configureMaplibreWorker(): Promise<void> {
  ready ??= (async () => {
    if (import.meta.env.MODE === 'demo') {
      const { default: source } = await import('maplibre-gl/dist/maplibre-gl-worker.mjs?raw')
      const classicSource = source.replace(ESM_EXPORT_TAIL, '')
      const blobUrl = URL.createObjectURL(new Blob([classicSource], { type: 'text/javascript' }))
      setWorkerUrl(`${blobUrl}#maplibre-worker.cjs`)
      return
    }
    const { default: url } = await import('maplibre-gl/dist/maplibre-gl-worker.mjs?url')
    setWorkerUrl(url)
  })().catch((error: unknown) => {
    ready = null
    throw error
  })
  return ready
}
