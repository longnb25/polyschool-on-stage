// ===== DANH SÁCH 6 CLIP DỰ THI =====
// Id (clip1..clip6) KHÔNG được đổi vì firestore.rules đang dùng các id này.
// "videoUrl": video đặt trong assets/videos/ (phát trực tiếp trên web).
// "youtubeId": nếu muốn dùng YouTube thay cho video tải lên (ưu tiên videoUrl nếu có cả hai).
// "cover": ảnh bìa; bỏ trống thì dùng thumbnail YouTube (nếu có youtubeId).
export const CLIPS = [
  { id: "clip1", title: "Sự hi sinh thầm lặng", team: "CRAB FIX", desc: "Lớp SD2103", videoUrl: "assets/videos/mv1.mp4", youtubeId: "", cover: "assets/videos/mv1.jpg" },
  { id: "clip2", title: "Đi tìm bình yên", team: "HEXAGON", desc: "Lớp SD2103", videoUrl: "assets/videos/mv2.mp4", youtubeId: "", cover: "assets/videos/mv2.jpg" },
  { id: "clip3", title: "Những lời hứa bỏ quên", team: "HKT", desc: "Lớp GD2102", videoUrl: "assets/videos/mv3.mp4", youtubeId: "", cover: "assets/videos/mv3.jpg" },
  { id: "clip4", title: "Ngây ngô", team: "LAST AUTUMN", desc: "Lớp GD2102", videoUrl: "assets/videos/mv4.mp4", youtubeId: "", cover: "assets/videos/mv4.jpg" },
  { id: "clip5", title: "Hẹn ước thanh xuân", team: "QUA MÔN LÀ ĐƯỢC", desc: "Lớp DM2101", videoUrl: "assets/videos/mv5.mp4", youtubeId: "", cover: "assets/videos/mv5.jpg" },
  { id: "clip6", title: "Việt Nam ơi", team: "SKY", desc: "Lớp SD2103", videoUrl: "assets/videos/mv6.mp4", youtubeId: "", cover: "assets/videos/mv6.jpg" },
];

// Thời gian bình chọn (giờ Việt Nam, UTC+7)
export const VOTE_START = new Date("2026-12-01T19:00:00+07:00");
export const VOTE_END = new Date("2026-12-03T12:00:00+07:00");
