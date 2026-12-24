import { defaults, type Settings } from "./rules";
export async function read(): Promise<Settings> {
  return (await browser.storage.local.get("settings")).settings ?? defaults;
}
export async function save(settings: Settings) {
  await browser.storage.local.set({ settings });
}
