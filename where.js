// 함께하기 서버의 주소. 이 Mac(localhost)에서는 지금 연 서버를 쓰고, 시험할 때만 ?port=로 이 Mac의 다른 문을 고를 수 있다.
//  인터넷 주소는 주소창으로 바꿀 수 없다(가짜 서버로 이끄는 링크를 막는다). 비어 있으면 함께하기와 계정 보관이 꺼진다.
const CLOUD = 'https://mongeul-world.neezu-crypto.workers.dev', SHOP_ = 'https://neezu-crypto.github.io/streamer-game-series-shop/server-rental.html', here = new URL(location.href), local = ['localhost', '127.0.0.1'].includes(here.hostname), port = here.searchParams.get('port') || '';
export const LOCAL = local, SHOP = SHOP_;
export const ROOM = (here.searchParams.get('server') || '').slice(0, 24); // 개인 서버(스트리머의 SOOP 아이디). 비어 있으면 무료 서버
export const SERVER = local ? (/^\d{4,5}$/.test(port) ? `http://${here.hostname}:${port}` : here.origin) : CLOUD, SOCKET = SERVER && `${SERVER.replace(/^http/, 'ws')}/room${ROOM ? `?s=${encodeURIComponent(ROOM)}` : ''}`;
// 음원 폴더. 인터넷에서는 Cloudflare에서 받는다(화면의 공개 저장소에 음원 파일을 넣지 않기 위해). 이 Mac에서는 sfx 폴더를 그대로 쓴다.
//  Cloudflare에서는 sfx 안의 파일이 주소 바로 아래에 놓인다(server/wrangler.jsonc의 assets).
export const SOUNDS = !local && CLOUD ? `${CLOUD}/` : new URL('./sfx/', import.meta.url).href;
