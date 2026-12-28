import { useEffect } from 'react';

/**
 * Farbe der iOS-Statusleiste in der Web-App vom Homescreen.
 * Ab iOS 26 liest das System sie an einem festen Element ab, das oben die volle Breite hat und höher als 10 Pixel ist; bis iOS 18 gilt theme-color.
 * Neu abgelesen wird sicher nur, wenn ein solches Element dazukommt oder verschwindet. Deshalb wird die Kante ersetzt, nicht umgefärbt.
 * Die Kante liegt hinter der Seite (scripts/build-web.mjs). vorn: über einem Dialog, sonst bliebe die Leiste neben der abgedunkelten Seite hell.
 */
export function Rand({ farbe, vorn }: { farbe: string; vorn?: boolean }) {
  useEffect(() => {
    const k = document.createElement('div');
    k.className = 'rand'; k.setAttribute('aria-hidden', 'true'); k.style.backgroundColor = farbe; if (vorn) k.style.zIndex = '99999';
    document.body.append(k);
    document.getElementById('rand')?.remove(); // die Kante aus der HTML-Datei galt nur bis zum Start
    const alt = [...document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')], m = document.createElement('meta');
    m.name = 'theme-color'; m.content = farbe; alt.forEach((x) => x.remove()); document.head.append(m);
    return () => { k.remove(); if (vorn) { m.remove(); document.head.append(...alt); } };
  }, [farbe, vorn]);
  return null;
}
