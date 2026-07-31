// Bundled example applications, discovered from the apps/ folder tree the same
// way a user-loaded application folder would be: a manifest plus its model
// files. import.meta.glob loads the whole tree as raw strings at build time.
import { loadApplication, type Application } from '../app/application'

const RAW = import.meta.glob('./apps/**/*.{arch,func,json,config}', {
  query: '?raw',
  eager: true,
  import: 'default',
}) as Record<string, string>

export interface ExampleApp {
  id: string
  application: Application
}

function buildExampleApps(): ExampleApp[] {
  const apps: ExampleApp[] = []
  for (const path of Object.keys(RAW).sort()) {
    if (!path.endsWith('/stratum.app.json')) continue
    // id = the app folder name (…/apps/<id>/stratum.app.json)
    const id = path.replace(/\/stratum\.app\.json$/, '').replace(/^.*\//, '')
    apps.push({ id, application: loadApplication(RAW, path) })
  }
  return apps
}

export const EXAMPLE_APPS: ExampleApp[] = buildExampleApps()

export const DEFAULT_APP: ExampleApp =
  EXAMPLE_APPS.find((a) => a.id === 'shopflow') ?? EXAMPLE_APPS[0]
