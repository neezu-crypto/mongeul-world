// 접속자 집계에서 세는 것. 화면(count.js)과 서버(server/tally.js)가 같은 목록을 쓴다. 여기 없는 것은 보내지도 받지도 않는다.
//  모두 "그날 그것을 한 브라우저의 수"다. 누가 했는지는 보내지 않는다.
export const COME = { day: '온 브라우저', back: '전에도 온 적 있음', next: '어제도 옴', phone: '휴대폰·태블릿', nogl: '3D를 못 그림' };
export const PLAY = { solo: '혼자 하기', multi: '여럿이 하기' };
export const STAY = { m1: '1분 넘게', m5: '5분 넘게', m15: '15분 넘게', m30: '30분 넘게' }, MINUTES = { m1: 1, m5: 5, m15: 15, m30: 30 };
export const DID = { tower: '🗼 등대 오르기', fall: '☂️ 우산 낙하', climb: '🧗 파쿠르', swim: '🏊 헤엄', bike: '🚲 자전거', sled: '🛷 썰매', boat: '🛶 나무배', ship: '🚢 유람선', air: '🎈 열기구', glide: '🪂 패러글라이딩', lift: '🚡 케이블카', sea: '💦 해상전투', race: '🏁 자전거 경주', tramp: '🤸 트램펄린', fish: '🎣 낚시', cook: '🍳 요리', house: '🏠 집 안', tent: '⛺ 텐트 안' };
export const ASK = { more: '서버 추가 신청' }; // 단추를 누른 브라우저만, 하루가 아니라 통틀어 한 번
export const KEYS = Object.keys({ ...COME, ...PLAY, ...STAY, ...DID, ...ASK });
/** 한국 날짜 YYYY-MM-DD */
export const dayOf = (t) => new Date(t + 9 * 3600e3).toISOString().slice(0, 10);
