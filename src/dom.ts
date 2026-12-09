// Tiny DOM helpers: pages render HTML strings, so every dynamic value goes through esc().
export const esc = (v: unknown) =>
  String(v).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export const $ = <T extends HTMLElement = HTMLElement>(sel: string, root: ParentNode = document) =>
  root.querySelector<T>(sel);

export const errorBox = (e: unknown) => `<p class="error">Lỗi: ${esc(e)}</p>`;
