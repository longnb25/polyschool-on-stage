// ===== DANH SÁCH 6 CLIP DỰ THI =====
// Khi có link YouTube, chỉ cần điền "youtubeId" (phần sau v= hoặc sau youtu.be/).
// Ví dụ link https://www.youtube.com/watch?v=dQw4w9WgXcQ  ->  youtubeId: "dQw4w9WgXcQ"
// Id (clip1..clip6) KHÔNG được đổi vì firestore.rules đang dùng các id này.
export const CLIPS = [
  { id: "clip1", title: "Tên MV số 1", team: "Tên đội / lớp", desc: "Mô tả ngắn về MV.", youtubeId: "", cover: "" },
  { id: "clip2", title: "Tên MV số 2", team: "Tên đội / lớp", desc: "Mô tả ngắn về MV.", youtubeId: "", cover: "" },
  { id: "clip3", title: "Tên MV số 3", team: "Tên đội / lớp", desc: "Mô tả ngắn về MV.", youtubeId: "", cover: "" },
  { id: "clip4", title: "Tên MV số 4", team: "Tên đội / lớp", desc: "Mô tả ngắn về MV.", youtubeId: "", cover: "" },
  { id: "clip5", title: "Tên MV số 5", team: "Tên đội / lớp", desc: "Mô tả ngắn về MV.", youtubeId: "", cover: "" },
  { id: "clip6", title: "Tên MV số 6", team: "Tên đội / lớp", desc: "Mô tả ngắn về MV.", youtubeId: "", cover: "" },
];
// "cover": nếu muốn ảnh bìa riêng, đặt file vào assets/ rồi ghi "assets/ten-file.jpg".
// Bỏ trống thì web tự lấy ảnh thumbnail của YouTube.

// Thời gian bình chọn (giờ Việt Nam, UTC+7)
export const VOTE_START = new Date("2026-12-01T19:00:00+07:00");
export const VOTE_END = new Date("2026-12-03T12:00:00+07:00");
