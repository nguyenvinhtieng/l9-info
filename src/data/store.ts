import { useEffect, useState } from "react";
import { publicUrl } from "../lib/publicUrl";
import { decoders, type Dataset, type DatasetName } from "./decode";

export interface SpriteMeta { cols: number; rows: number; tile: number; count: number; url: string }
export interface Manifest { updatedAt: string; counts: Record<string, number>; sprites: Record<string, SpriteMeta> }

const cache = new Map<string, unknown>();
const pending = new Map<string, Promise<unknown>>();

function load<T>(key: string, url: string, decode: (raw: unknown) => T): Promise<T> {
  if (cache.has(key)) return Promise.resolve(cache.get(key) as T);
  if (!pending.has(key)) {
    pending.set(
      key,
      fetch(url)
        .then((r) => {
          if (!r.ok) throw new Error(`HTTP ${r.status} ${url}`);
          return r.json();
        })
        .then((raw) => {
          const v = decode(raw);
          cache.set(key, v);
          return v;
        })
        .finally(() => pending.delete(key)),
    );
  }
  return pending.get(key) as Promise<T>;
}

function patchManifest(raw: unknown): Manifest {
  const m = raw as Manifest;
  for (const s of Object.values(m.sprites ?? {})) {
    s.url = publicUrl(s.url);
  }
  return m;
}

export function loadDataset<K extends DatasetName>(name: K): Promise<Dataset<K>> {
  return load(name, publicUrl(`/data/${name}.json`), decoders[name] as (raw: unknown) => Dataset<K>);
}

export function loadManifest(): Promise<Manifest> {
  return load("manifest", publicUrl("/data/manifest.json"), patchManifest);
}

function useLoaded<T>(key: string, loader: () => Promise<T>): { data: T | undefined; error: Error | undefined } {
  const [state, setState] = useState<{ key: string; data?: T; error?: Error }>(() => ({ key, data: cache.get(key) as T | undefined }));
  useEffect(() => {
    if (cache.has(key)) {
      setState({ key, data: cache.get(key) as T });
      return;
    }
    let alive = true;
    loader().then(
      (data) => alive && setState({ key, data }),
      (error: Error) => alive && setState({ key, error }),
    );
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return state.key === key ? { data: state.data, error: state.error } : { data: undefined, error: undefined };
}

export function useDataset<K extends DatasetName>(name: K) {
  return useLoaded(name, () => loadDataset(name)).data;
}

export function useDatasetState<K extends DatasetName>(name: K) {
  return useLoaded(name, () => loadDataset(name));
}

export function useManifest() {
  return useLoaded("manifest", loadManifest).data;
}

export interface MarketIcon { url: string; color: string; name: string }

/** Item icons downloaded from NEXT Market by `npm run sync-market`, keyed by item ID. Empty if never synced. */
export function useMarketIcons() {
  type Icons = Record<string, MarketIcon>;
  return useLoaded<Icons>("market-icons", () =>
    load<Icons>("market-icons", publicUrl("/data/market-icons.json"), (x) => {
      const icons = x as Icons;
      for (const icon of Object.values(icons)) {
        if (icon.url) icon.url = publicUrl(icon.url);
      }
      return icons;
    }).catch(() => {
      cache.set("market-icons", {});
      return {};
    }),
  ).data;
}
