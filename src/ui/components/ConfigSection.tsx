import { useStore } from '../../state/store'
import { AppConfigPanel } from './AppConfigPanel'

// A persistent Configuration section for the Visualize sidebars. Always shows
// the shared knobs (when the application defines any) so the 3D updates live as
// they change. Hidden for applications with no configuration.
export function ConfigSection() {
  const knobCount = useStore((s) => s.configurator.length)
  if (knobCount === 0) return null
  return (
    <section className="border-b border-studio-border p-3">
      <h3 className="mb-2 text-[11px] font-semibold tracking-wide text-studio-muted uppercase">
        Configuration
      </h3>
      <AppConfigPanel />
    </section>
  )
}
