// Checks GitHub for a newer release and opens its installer download in the browser.
import { getVersion } from "@tauri-apps/api/app";
import { openUrl } from "@tauri-apps/plugin-opener";

const LATEST_API = "https://api.github.com/repos/chienhnc/hsk-app/releases/latest";
export const REPO_URL = "https://github.com/chienhnc/hsk-app";
export const RELEASES_PAGE = `${REPO_URL}/releases/latest`;
/** Stays valid across versions: every release also attaches the installer under this fixed name. */
export const FIXED_DOWNLOAD = `${REPO_URL}/releases/latest/download/HocHSK_x64-setup.exe`;

export interface UpdateInfo {
  current: string;
  latest: string;
  newer: boolean;
  downloadUrl: string; // installer asset, or the release page when no .exe is attached
}

/** "v0.1.10" > "0.1.9"; non-numeric parts count as 0. */
export function isNewer(latest: string, current: string): boolean {
  const parse = (v: string) => v.replace(/^v/, "").split(".").map((n) => parseInt(n, 10) || 0);
  const a = parse(latest);
  const b = parse(current);
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    if ((a[i] ?? 0) !== (b[i] ?? 0)) return (a[i] ?? 0) > (b[i] ?? 0);
  }
  return false;
}

export async function checkForUpdate(): Promise<UpdateInfo> {
  const current = await getVersion();
  const res = await fetch(LATEST_API, { headers: { Accept: "application/vnd.github+json" } });
  if (!res.ok) throw new Error(`Không hỏi được GitHub (mã ${res.status})`);
  const rel: { tag_name: string; assets: { name: string; browser_download_url: string }[] } = await res.json();
  const setup = rel.assets.find((a) => /-setup\.exe$/i.test(a.name)) ?? rel.assets.find((a) => /\.exe$/i.test(a.name));
  const latest = rel.tag_name.replace(/^v/, "");
  return { current, latest, newer: isNewer(latest, current), downloadUrl: setup?.browser_download_url ?? RELEASES_PAGE };
}

/** Opens the installer link; the browser saves it to Downloads. */
export const downloadUpdate = (u: UpdateInfo) => openUrl(u.downloadUrl);
