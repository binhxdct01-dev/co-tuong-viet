const LESSONS_PROGRESS_KEY = "cotuong_viet_lessons_v1";

const XIANGQI_LESSONS = [
  {
    id: 1,
    title: "Bài 1: Giới thiệu bàn cờ và 7 loại quân",
    guide: "Bàn cờ có 9 đường dọc, 10 đường ngang, sông Sở Hà – Hán Giới ở giữa và 7 loại quân: Tướng, Sĩ, Tượng, Xe, Mã, Pháo, Tốt.",
    fen: "rheakabnr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/9/RHEAKABNR r",
    focus: null,
    quiz: {
      question: "Bàn cờ tướng có bao nhiêu loại quân khác nhau?",
      options: ["6 loại", "7 loại", "8 loại"],
      answer: 1
    }
  },
  {
    id: 2,
    title: "Bài 2: Cách di chuyển của Tướng",
    guide: "Tướng đi từng ô ngang hoặc dọc trong Cửu cung (3×3), không được ra ngoài cung và không được đối mặt trực tiếp với Tướng địch.",
    fen: "4k4/9/9/9/9/9/9/9/9/4K4 r",
    focus: { r: 9, c: 4 },
    quiz: {
      question: "Tướng được phép đi ra khỏi Cửu cung không?",
      options: ["Có, khi qua sông", "Không bao giờ", "Chỉ khi bị chiếu"],
      answer: 1
    }
  },
  {
    id: 3,
    title: "Bài 3: Cách đi Sĩ và Tượng",
    guide: "Sĩ đi chéo 1 ô trong cung. Tượng đi chéo 2 ô (chữ Điền), không qua sông và bị cản nếu điểm giữa có quân.",
    fen: "4k4/9/9/9/9/9/9/9/4A4/2B1K4 r",
    focus: { r: 9, c: 2 },
    quiz: {
      question: "Tượng có được đi qua sông Sở Hà – Hán Giới không?",
      options: ["Có", "Không", "Chỉ khi ăn quân"],
      answer: 1
    }
  },
  {
    id: 4,
    title: "Bài 4: Cách đi Xe",
    guide: "Xe đi thẳng ngang hoặc dọc không giới hạn số ô trống, ăn quân ngay trên đường đi nếu không bị cản.",
    fen: "4k4/9/9/9/9/9/9/9/9/4K3R r",
    focus: { r: 9, c: 8 },
    quiz: {
      question: "Xe có cần quân làm ngòi để ăn quân đối phương không?",
      options: ["Có", "Không", "Chỉ khi chiếu tướng"],
      answer: 1
    }
  },
  {
    id: 5,
    title: "Bài 5: Cách đi Mã và luật cản Mã",
    guide: "Chạm vào Mã ở (9,7): có 1 quân Tốt ở (8,7) cản chân Mã nên Mã không thể nhảy lên hàng 7 cột 8. Hãy thử chạm vào Mã để xem điểm hợp lệ.",
    fen: "4k4/9/9/9/9/9/9/4P4/9/4K2N1 r",
    focus: { r: 9, c: 7 },
    quiz: {
      question: "Điều gì làm Mã bị cản (bẻ chân)?",
      options: ["Có quân ở ô ngang/dọc kề bên theo hướng nhảy", "Có quân ở ô đích", "Mã đứng ở biên"],
      answer: 0
    }
  },
  {
    id: 6,
    title: "Bài 6: Cách đi Pháo và ăn quân",
    guide: "Pháo đi ngang/dọc như Xe khi không ăn quân, nhưng muốn ăn quân phải nhảy qua đúng 1 quân làm ngòi.",
    fen: "4k4/4p4/9/9/9/4P4/9/9/9/4K2C1 r",
    focus: { r: 9, c: 7 },
    quiz: {
      question: "Pháo cần bao nhiêu quân làm ngòi để ăn quân?",
      options: ["0 quân", "Đúng 1 quân", "2 quân trở lên"],
      answer: 1
    }
  },
  {
    id: 7,
    title: "Bài 7: Cách đi Tốt trước và sau qua sông",
    guide: "Trước khi qua sông, Tốt chỉ tiến thẳng 1 ô. Sau khi qua sông, Tốt có thể tiến thẳng hoặc sang ngang 1 ô.",
    fen: "4k4/9/9/9/4P4/9/3P5/9/9/4K4 r",
    focus: { r: 4, c: 4 },
    quiz: {
      question: "Sau khi qua sông, Tốt có thể đi hướng nào?",
      options: ["Chỉ sang ngang", "Tiến thẳng hoặc sang ngang", "Lùi về sau"],
      answer: 1
    }
  },
  {
    id: 8,
    title: "Bài 8: Chiếu tướng, chống chiếu, chiếu bí",
    guide: "Khi bị chiếu, bạn phải đỡ chiếu: ăn quân chiếu, đặt quân chắn (trừ Mã/Pháo sát), hoặc di chuyển Tướng.",
    fen: "4k4/9/9/9/9/9/9/9/4R4/3K5 b",
    focus: { r: 9, c: 3 },
    quiz: {
      question: "Khi bị chiếu, hành động nào KHÔNG hợp lệ?",
      options: ["Di chuyển Tướng sang ô an toàn", "Đi quân khác mà không đỡ chiếu", "Ăn quân đang chiếu"],
      answer: 1
    }
  },
  {
    id: 9,
    title: "Bài 9: Luật hai Tướng không được đối mặt",
    guide: "Hai Tướng không được đứng cùng một cột nếu không có quân nào nằm giữa hai Tướng.",
    fen: "4k4/9/9/9/9/9/9/9/9/4K4 r",
    focus: { r: 9, c: 4 },
    quiz: {
      question: "Hai Tướng có thể đối mặt trên cùng cột khi nào?",
      options: ["Không bao giờ ở thế hợp lệ", "Khi hết giờ", "Khi còn Xe"],
      answer: 0
    }
  },
  {
    id: 10,
    title: "Bài 10: Các khai cuộc cơ bản",
    guide: "Pháo đầu (Pháo 2 bình 5) là khai cuộc phổ biến nhất, mở đường tấn công trung lộ và hỗ trợ Mã/Xe.",
    fen: "rheakabnr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/9/RHEAKABNR r",
    focus: { r: 7, c: 1 },
    quiz: {
      question: "Khai cuộc 'Pháo đầu' thường đưa Pháo vào cột nào?",
      options: ["Cột 1 (biên)", "Cột 5 (giữa bàn cờ)", "Cột 8"],
      answer: 1
    }
  },
  {
    id: 11,
    title: "Bài 11: Chiến thuật ăn quân",
    guide: "Quan sát quân không được bảo vệ hoặc dùng đòn đôi (tấn công 2 mục tiêu cùng lúc) để tạo lợi thế vật chất.",
    fen: "4k4/9/9/3n5/9/9/9/4R4/9/4K4 r",
    focus: { r: 7, c: 4 },
    quiz: {
      question: "Trước khi ăn quân bằng Xe, cần kiểm tra điều gì?",
      options: ["Ô đích có được đối thủ bảo vệ không", "Màu nền bàn cờ", "Số lần đảo cờ"],
      answer: 0
    }
  },
  {
    id: 12,
    title: "Bài 12: Các thế chiếu hết cơ bản",
    guide: "Song Xe phối hợp hoặc Xe + Pháo ép Tướng vào góc/biên cung để tạo sát cuộc.",
    fen: "4k4/9/9/9/9/9/9/4R4/4R4/3K5 r",
    focus: { r: 8, c: 4 },
    quiz: {
      question: "Thế 'Song Xe ép Tướng' thường dùng để làm gì?",
      options: ["Đổi quân hòa cờ", "Khóa hàng/cột và chiếu hết", "Giữ Tốt qua sông"],
      answer: 1
    }
  }
];

const XiangqiLessons = (() => {
  function loadProgress() {
    try {
      return JSON.parse(localStorage.getItem(LESSONS_PROGRESS_KEY) || "[]");
    } catch (_) {
      return [];
    }
  }

  function markCompleted(id) {
    const set = new Set(loadProgress());
    set.add(id);
    const arr = Array.from(set);
    localStorage.setItem(LESSONS_PROGRESS_KEY, JSON.stringify(arr));
    return arr;
  }

  function getLesson(id) {
    return XIANGQI_LESSONS.find(l => l.id === Number(id)) || XIANGQI_LESSONS[0];
  }

  return {
    all: XIANGQI_LESSONS,
    getLesson,
    loadProgress,
    markCompleted
  };
})();
