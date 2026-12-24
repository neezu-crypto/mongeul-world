// 크리스마스 철에만 연주 목록에 오르는 곡. 저작권이 끝난 옛 가락(징글벨 1857, 고요한 밤 1818)을 이 게임에 맞게 직접 옮겨 적었다
import { SONGS as PIECES, left } from './charts.js?v=190';
import { SONGS, tune } from './melody.js?v=190';
const B1 = 'E5:1 E5 E5:2 E5:1 E5 E5:2 E5:1 G5 C5:1.5 D5:0.5 E5:4 F5:1 F5 F5:1.5 F5:0.5 F5:1 E5 E5 E5:0.5 E5', BELLS = `${B1} E5:1 D5 D5 E5 D5:2 G5 ${B1} G5:1 G5 F5 D5 C5:4`, BELLS_L = 'C C C C C C C C F F C C G G G G C C C C C C C C F F C C G G C C';
const N1 = 'G4:1.5 A4:0.5 G4:1 E4:3', N2 = `A4:2 A4:1 C5:1.5 B4:0.5 A4:1 ${N1}`, NIGHT = `${N1} ${N1} D5:2 D5:1 B4:3 C5:2 C5:1 G4:3 ${N2} ${N2} D5:2 D5:1 F5:1.5 D5:0.5 B4:1 C5:3 E5:3 C5:1 G4 E4 G4:1.5 F4:0.5 D4:1 C4:6`;
export const CAROLS = {
  bells: { name: '징글벨', bpm: 138, tune: `${BELLS} ${BELLS}`, left: left(`${BELLS_L} ${BELLS_L}`, 2) },
  night: { name: '고요한 밤', bpm: 84, tune: NIGHT, left: left('C C C C G G C C F F C C F F C C G G C C C G C C', 3) },
};
export function addCarols() {
  Object.assign(PIECES, CAROLS);
  SONGS.bells = { name: '징글벨', notes: tune('3 3 3= 3 3 3= 3 5 1 2 3= 4 4 4 4 4 3 3 3 3 2 2 3 2= 5= 3 3 3= 3 3 3= 3 5 1 2 3= 4 4 4 4 4 3 3 3 5 5 4 2 1=') };
  SONGS.night = { name: '고요한 밤', notes: tune('5 6- 5 3= 5 6- 5 3= 8= 8 7= 8= 8 5= 6= 6 8 7- 6 5 6- 5 3= 6= 6 8 7- 6 5 6- 5 3= 7= 7 8 7- 5 8= 8= 8 5 3 5 4- 2 1=') };
}
