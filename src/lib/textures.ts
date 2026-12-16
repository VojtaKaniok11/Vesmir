import { useEffect, useState } from "react";
import { DataTexture, LinearFilter, LinearMipmapLinearFilter, NoColorSpace, RepeatWrapping, SRGBColorSpace, Texture, TextureLoader, WebGLRenderer } from "three";

const cache = new Map<string, Promise<Texture>>();
const loader = new TextureLoader();

/** Jednobarevná textura, dokud se nenačte skutečná mapa (nebo kdyby její načtení selhalo). */
export function solid(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  const t = new DataTexture(new Uint8Array([n >> 16, (n >> 8) & 255, n & 255, 255]), 1, 1);
  t.colorSpace = SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}

export function loadTexture(name: string, gl: WebGLRenderer, srgb = true) {
  const key = name + srgb;
  let p = cache.get(key);
  if (!p) {
    p = loader.loadAsync(`/textures/${name}${name.includes(".") ? "" : ".webp"}`).then((t) => {
      t.colorSpace = srgb ? SRGBColorSpace : NoColorSpace;
      t.wrapS = RepeatWrapping;
      t.minFilter = LinearMipmapLinearFilter;
      t.magFilter = LinearFilter;
      t.anisotropy = Math.min(16, gl.capabilities.getMaxAnisotropy());
      gl.initTexture(t);
      return t;
    });
    p.catch(() => cache.delete(key));
    cache.set(key, p);
  }
  return p;
}

/** Načte texturu a předá ji, jakmile je připravená. `enabled` umožňuje odložit velké mapy na přiblížení. */
export function useTextureInto(name: string | null, gl: WebGLRenderer, apply: (t: Texture) => void, srgb = true, enabled = true) {
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    if (!name || !enabled) return;
    let alive = true;
    loadTexture(name, gl, srgb).then((t) => { if (alive) { apply(t); setLoaded(true); } }, () => {});
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [name, gl, srgb, enabled]);
  return loaded;
}
