// Start screen: shortcuts to each learning mode.
export function homePage(view: HTMLElement) {
  view.innerHTML = `
    <h1 class="hanzi">学汉语</h1>
    <p class="muted">Học tiếng Trung và ôn thi HSK</p>
    <div class="menu">
      <a class="card-link" href="#/study"><b>Học thẻ</b><span>Học từ mới và ôn từ cũ theo lịch</span></a>
      <a class="card-link" href="#/grammar"><b>Ngữ pháp</b><span>Điểm ngữ pháp HSK, ví dụ và bài tập</span></a>
      <a class="card-link" href="#/write"><b>Luyện viết</b><span>Viết chữ Hán đúng thứ tự nét</span></a>
      <a class="card-link" href="#/quiz"><b>Thi thử</b><span>Trắc nghiệm từ vựng có hẹn giờ</span></a>
      <a class="card-link" href="#/stats"><b>Thống kê</b><span>Tiến độ theo cấp, chuỗi ngày học</span></a>
      <a class="card-link" href="#/words"><b>Từ vựng</b><span>Xem từ theo đề và cấp, bấm để nghe</span></a>
    </div>`;
}
