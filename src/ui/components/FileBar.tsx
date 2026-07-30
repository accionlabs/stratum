import { useRef } from 'react'

interface Props {
  getText: () => string
  onLoad: (text: string) => void
  fileName?: string
}

// Minimal typings for the File System Access API (not always in lib.dom).
interface SavePickerWindow {
  showSaveFilePicker?: (opts?: unknown) => Promise<FileSystemFileHandle>
  showOpenFilePicker?: (opts?: unknown) => Promise<FileSystemFileHandle[]>
}

// Open and save .arch files client-side: File System Access API when available,
// with a download / hidden-input fallback otherwise. No backend, nothing leaves
// the device.
export function FileBar({ getText, onLoad, fileName = 'model.arch' }: Props) {
  const inputRef = useRef<HTMLInputElement>(null)
  const w = window as unknown as SavePickerWindow

  async function handleSave() {
    const text = getText()
    if (w.showSaveFilePicker) {
      try {
        const handle = await w.showSaveFilePicker({
          suggestedName: fileName,
          types: [{ description: 'Stratum model', accept: { 'text/plain': ['.arch'] } }],
        })
        const writable = await (handle as unknown as { createWritable(): Promise<{ write(d: string): Promise<void>; close(): Promise<void> }> }).createWritable()
        await writable.write(text)
        await writable.close()
        return
      } catch (err) {
        if ((err as DOMException)?.name === 'AbortError') return
        // fall through to download
      }
    }
    const blob = new Blob([text], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = fileName
    a.click()
    URL.revokeObjectURL(url)
  }

  async function handleOpen() {
    if (w.showOpenFilePicker) {
      try {
        const [handle] = await w.showOpenFilePicker({
          types: [{ description: 'Stratum model', accept: { 'text/plain': ['.arch'] } }],
        })
        const file = await handle.getFile()
        onLoad(await file.text())
        return
      } catch (err) {
        if ((err as DOMException)?.name === 'AbortError') return
      }
    }
    inputRef.current?.click()
  }

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={handleOpen}
        className="rounded border border-studio-border bg-studio-panel2 px-2.5 py-1 text-xs text-studio-ink hover:bg-studio-border"
      >
        Open
      </button>
      <button
        type="button"
        onClick={handleSave}
        className="rounded border border-studio-border bg-studio-panel2 px-2.5 py-1 text-xs text-studio-ink hover:bg-studio-border"
      >
        Save
      </button>
      <input
        ref={inputRef}
        type="file"
        accept=".arch,text/plain"
        className="hidden"
        onChange={async (e) => {
          const file = e.target.files?.[0]
          if (file) onLoad(await file.text())
          e.target.value = ''
        }}
      />
    </div>
  )
}
