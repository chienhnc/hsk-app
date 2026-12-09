// Backup/restore of study progress, data sources and licenses.
import { invoke } from "@tauri-apps/api/core";
import { open, save } from "@tauri-apps/plugin-dialog";
import { getVersion } from "@tauri-apps/api/app";
import { $, errorBox, esc } from "../dom";
import { icons } from "../icons";
import { openUrl } from "@tauri-apps/plugin-opener";
import { checkForUpdate, downloadUpdate, FIXED_DOWNLOAD, RELEASES_PAGE, REPO_URL } from "../update-check";

const FILTER = [{ name: "Dữ liệu Học HSK", extensions: ["sqlite3"] }];

export function aboutPage(view: HTMLElement) {
  view.innerHTML = `
    <h2>Sao lưu dữ liệu</h2>
    <p class="muted">Lưu toàn bộ tiến độ học (thẻ, lịch ôn, kết quả thi) ra một file, để chép sang máy khác hoặc phòng mất máy.</p>
    <div class="picker">
      <button class="primary" id="export">Sao lưu ra file…</button>
      <button id="import">Khôi phục từ file…</button>
    </div>
    <div id="msg"></div>

    <h2>Cập nhật</h2>
    <p class="muted">Phiên bản đang dùng: <b id="cur-ver">…</b>. Bản mới được tải từ trang GitHub của ứng dụng; tiến độ học được giữ nguyên khi cài đè.</p>
    <div class="picker">
      <button class="primary" id="check-update">${icons.download(17)} Kiểm tra cập nhật</button>
    </div>
    <div id="update-msg"></div>

    <h2>Giới thiệu</h2>
    <p>Học HSK: học từ vựng, ngữ pháp và ôn thi HSK, chạy hoàn toàn không cần mạng.</p>
    <div class="panel-card link-card">
      <p>${icons.download(17)} <b>Tải bộ cài bản mới nhất</b> (link cố định, gửi cho người khác cũng được):<br>
        <a href="${FIXED_DOWNLOAD}" data-ext>${FIXED_DOWNLOAD}</a></p>
      <p>${icons.words(17)} <b>Mã nguồn công khai</b>, ai cũng tải về được:<br>
        <a href="${REPO_URL}" data-ext>${REPO_URL}</a><br>
        <code>git clone ${REPO_URL}.git</code></p>
    </div>
    <h3>Nguồn dữ liệu và giấy phép</h3>
    <ul class="about-list">
      <li>Danh sách từ HSK 2.0/3.0: <i>complete-hsk-vocabulary</i> (drkameleon), giấy phép MIT. Nghĩa tiếng Anh gốc từ CC-CEDICT (CC BY-SA 4.0).</li>
      <li>Nghĩa tiếng Việt và nội dung ngữ pháp: tự soạn bằng máy, có thể còn sai sót.</li>
      <li>Thứ tự nét chữ: <i>Hanzi Writer</i> (MIT) và dữ liệu <i>hanzi-writer-data</i> / Make Me a Hanzi (Arphic Public License).</li>
      <li>Lịch ôn tập: thuật toán FSRS, thư viện <i>rs-fsrs</i> (MIT).</li>
      <li>Khung ứng dụng: Tauri (MIT/Apache-2.0), SQLite (public domain).</li>
    </ul>
    <p class="muted">Chi tiết: file THIRD-PARTY-LICENSES.md đi kèm mã nguồn.</p>`;
  const msg = $("#msg", view)!;
  getVersion().then((v) => ($("#cur-ver", view)!.textContent = v));
  // External links open in the system browser; a plain <a> would navigate the app window away.
  view.querySelectorAll<HTMLAnchorElement>("a[data-ext]").forEach(
    (a) => (a.onclick = (e) => (e.preventDefault(), openUrl(a.href))),
  );

  $("#check-update", view)!.onclick = async () => {
    const out = $("#update-msg", view)!;
    const btn = $<HTMLButtonElement>("#check-update", view)!;
    btn.disabled = true;
    out.innerHTML = `<p class="muted">Đang kiểm tra…</p>`;
    try {
      const u = await checkForUpdate();
      if (!u.newer) {
        out.innerHTML = `<div class="feedback-box ok">${icons.check(18)} Đang dùng bản mới nhất (${esc(u.current)}).</div>`;
        return;
      }
      out.innerHTML = `<div class="feedback-box ok">${icons.download(18)} Có bản mới ${esc(u.latest)} (đang dùng ${esc(u.current)}).</div>
        <button class="primary" id="get-update">${icons.download(17)} Tải bản ${esc(u.latest)}</button>
        <p class="muted">Tải xong, đóng ứng dụng rồi chạy file vừa tải để cài đè.</p>`;
      $("#get-update", view)!.onclick = () => downloadUpdate(u);
    } catch (e) {
      out.innerHTML = errorBox(e) + `<p class="muted">Kiểm tra kết nối mạng, hoặc mở ${esc(RELEASES_PAGE)} để tải thủ công.</p>`;
    } finally {
      btn.disabled = false;
    }
  };

  $("#export", view)!.onclick = async () => {
    const date = new Date().toISOString().slice(0, 10);
    const path = await save({ defaultPath: `hoc-hsk-${date}.sqlite3`, filters: FILTER });
    if (!path) return;
    try {
      await invoke("export_backup", { path });
      msg.innerHTML = `<p class="ok">Đã sao lưu: ${esc(path)}</p>`;
    } catch (e) {
      msg.innerHTML = errorBox(e);
    }
  };

  $("#import", view)!.onclick = async () => {
    const path = await open({ multiple: false, filters: FILTER });
    if (!path || !confirm("Khôi phục sẽ thay toàn bộ tiến độ học hiện tại bằng dữ liệu trong file. Tiếp tục?")) return;
    try {
      const safety = await invoke<string>("import_backup", { path });
      msg.innerHTML = `<p class="ok">Đã khôi phục. Dữ liệu cũ được giữ lại tại: ${esc(safety)}</p>`;
    } catch (e) {
      msg.innerHTML = errorBox(e);
    }
  };
}
