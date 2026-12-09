// Backup/restore of study progress, data sources and licenses.
import { invoke } from "@tauri-apps/api/core";
import { open, save } from "@tauri-apps/plugin-dialog";
import { $, errorBox, esc } from "../dom";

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

    <h2>Giới thiệu</h2>
    <p>Học HSK: học từ vựng, ngữ pháp và ôn thi HSK, chạy hoàn toàn không cần mạng.</p>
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
