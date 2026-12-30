// 밸런스 수치는 전부 여기에 있다.
const NIGHT = 720;                       // 첫닭이 우는 시각 (초)
const STAGES = [[0, '해시', '어스름이 깔린다'], [180, '자시', '귀신의 시간'], [360, '축시', '가장 깊은 밤'], [540, '인시', '범도 숨는 시간'], [720, '묘시', '동이 튼다']];

// 직접 쓰는 기술. cd 는 초
const SKILLS = {
  mudang:   { n: '굿판', d: '둘레의 요괴를 굳히고 체력을 되찾는다', cd: 38 },
  seonbi:   { n: '일필휘지', d: '먹물 파도로 모두 밀어내고 느리게 한다', cd: 32 },
  geomgaek: { n: '섬광베기', d: '무적으로 내달리며 길을 벤다', cd: 16 },
  hunter:   { n: '화살비', d: '화면의 요괴들 머리 위로 화살을 퍼붓는다', cd: 26 },
  herb:     { n: '쑥불', d: '쑥 연기를 피워 회복하고 요괴를 느리게 태운다', cd: 30 },
  duri:     { n: '방망이 쿵', d: '땅을 내리쳐 크게 날려 보낸다. 엽전도 나온다', cd: 20 },
  gwangdae: { n: '탈춤', d: '요괴들이 홀려 5초간 서로 싸운다', cd: 30 },
  eobu:     { n: '만선', d: '큰 그물로 둘레의 요괴를 한데 묶어 내리친다', cd: 28 },
  dosa:     { n: '분신술', d: '분신 둘이 10초간 곁에서 함께 싸운다', cd: 22 },
  chasa:    { n: '저승 사슬', d: '둘레를 사슬로 끌어와 묶고, 많이 다친 요괴는 바로 데려간다', cd: 26 },
  sansin:   { n: '백호 강림', d: '흰 호랑이를 타고 7초간 내달린다. 다치지 않고, 닿는 요괴를 들이받는다', cd: 26 }
};
const CHARS = {
  mudang:   { n: '연화', job: '무당', w: 'talis', cost: 0,   d: '부적으로 시작. 경험치를 15% 더 얻는다.', s: { xp: .15 } },
  seonbi:   { n: '유생', job: '선비', w: 'fan',   cost: 0, d: '부채로 시작. 무기를 12% 더 빨리 쓴다.', s: { cd: .12 } },
  hunter:   { n: '산이', job: '사냥꾼', w: 'bow',   cost: 0,   d: '각궁으로 시작. 치명타 확률 +8%.', s: { crit: .08 } },
  herb:     { n: '달래', job: '약초꾼', w: 'bean',  cost: 0,   d: '팥으로 시작. 1초에 체력 +0.5, 줍는 거리 +30%.', s: { regen: .5, mag: .3 } },
  gwangdae: { n: '탈이', job: '광대', w: 'top', cost: 0, d: '팽이로 시작. 걸음 +12%.', s: { move: .12 } },
  eobu:     { n: '바우', job: '어부', w: 'net', cost: 0, d: '투망으로 시작. 체력 +30, 엽전 +20%.', s: { hp: 30, gold: .2 } },
  geomgaek: { n: '무진', job: '검객', w: 'blade', cost: 600, d: '신칼로 시작. 피해 +12%, 체력 +20, 받는 피해 -1.', s: { dmg: .12, hp: 20, armor: 1 } },
  duri:     { n: '두리', job: '꼬마 도깨비', w: 'fire', cost: 900, d: '도깨비불로 시작. 피해 +12%, 걸음 +10%, 체력 -15.', s: { dmg: .12, move: .1, hp: -15 } },
  dosa:     { n: '우치', job: '도사', w: 'bolt', cost: 1500, d: '벼락으로 시작. 피해 +20%, 체력 +30, 무기를 10% 더 빨리 쓴다.', s: { dmg: .2, hp: 30, cd: .1 } },
  chasa:    { n: '강림', job: '저승차사', w: 'bell', cost: 2500, d: '무당방울로 시작. 피해 +20%, 체력 +40, 1초에 체력 +0.6.', s: { dmg: .2, hp: 40, regen: .6 } },
  sansin:   { n: '백운', job: '산신령', w: 'tiger', cost: 10000, d: '호랑이 혼령으로 시작. 피해 +20%, 체력 +60, 무기를 12% 더 빨리 쓴다. 1초에 체력 +0.6.', s: { dmg: .2, hp: 60, cd: .12, regen: .6 } }
};
// 새 캐릭터의 기술. charm: 홀린 시간, 우두머리에게는 elite 만큼
const TOTEM = { t: 7, beat: .8, gap: 85, line: .45 }, STARS = { t: 4.5, reach: 270, boom: 78, boss: .4 }, KITE = { spin: 1.7, beat: .4 }, JAR = { reach: 420, slow: 1.6, wisps: 4 };   // 새 무기 넷의 고정값
const RIDE = { t: 7, speed: .4, r: 70, dmg: 85, beat: .4, roar: 1.5, reach: 230, shout: 60, stun: .7 };   // 백호를 타는 시간, 더해지는 걸음, 들이받기, 포효
const CLONE = { t: 10, cd: .36, dmg: 38 }, CHAIN = { r: 300, cut: .4, stun: 1.6 };   // 분신이 머무는 시간과 공격 / 사슬이 닿는 거리, 바로 데려가는 체력 비율
const DANCE = { r: 300, t: 5, elite: 2.5 }, HAUL = { r: 320, t: 1.6, off: 170 };

const PSLOTS = 6;                        // 장신구 수 (전용 보물은 세지 않는다)
const SLOTS = 6;                         // 한 판에 드는 무기 수. 바꾸면 서버의 game_apply 한도도 함께 바꾼다
// st(레벨 1~6, 각성 여부) → 그 레벨의 능력치
const WEAPONS = {
  talis: { n: '부적', p: 'ink', d: '가까운 요괴를 쫓아가 붙는다', evo: '만장부', ed: '부적 떼가 쏟아지고, 붙는 자리마다 터진다',
    st: (l, e) => ({ dmg: 10 + l * 3 + e * 5, n: 1 + (l >> 1) + e * 2, cd: 1 - l * .05 - e * .28, pierce: 1 + (l > 3) + e * 2 }) },
  bell: { n: '무당방울', p: 'ring', d: '몸 둘레를 돌며 요괴를 쳐낸다', evo: '칠성방울', ed: '두 겹의 방울이 쉼 없이 돈다',
    st: (l, e) => ({ dmg: 19 + l * 9.5 + e * 44, n: 2 + (l >> 1) + e * 1, r: 66 + l * 5 + e * 14 }) },
  bean: { n: '팥', p: 'pouch', d: '가까운 요괴에게 팥을 흩뿌린다', evo: '팥 소나기', ed: '사방으로 팥이 퍼붓는다',
    st: (l, e) => ({ dmg: 8 + l * 3 + e * 12, n: 4 + l + e * 10, cd: 1.35 - l * .07 - e * .2, pierce: 1 + (l > 4) + e }) },
  bolt: { n: '벼락', p: 'censer', d: '아무 요괴에게나 벼락이 떨어진다', evo: '천둥굿', ed: '벼락이 곁의 요괴에게 옮겨 붙는다',
    st: (l, e) => ({ dmg: 17 + l * 7.5 + e * 20, n: 1 + (l >> 1) + e * 2, r: 44 + l * 4 + e * 14, cd: 1.75 - l * .08 - e * .2 }) },
  blade: { n: '신칼', p: 'shoe', d: '가까운 요괴 쪽을 넓게 벤다', evo: '월광참', ed: '사방을 베고, 벤 만큼 체력을 되찾는다',
    st: (l, e) => ({ dmg: 28 + l * 13 + e * 80, r: 96 + l * 9 + e * 36, cd: 1.25 - l * .06 - e * .15 }) },
  drum: { n: '장구', p: 'ginseng', d: '둥 울려 둘레의 요괴를 밀어낸다', evo: '난장', ed: '연달아 울리고, 맞은 요괴가 굳는다',
    st: (l, e) => ({ dmg: 19 + l * 10.5 + e * 40, r: 104 + l * 12 + e * 36, cd: 2.3 - l * .12 - e * .35 }) },
  fire: { n: '도깨비불', p: 'clock', d: '땅에 불을 놓아 밟는 요괴를 태운다', evo: '푸른 들불', ed: '불이 커지고 요괴를 따라다닌다',
    st: (l, e) => ({ dmg: 5 + l * 2 + e * 9, n: 1 + (l >> 1) + e, r: 36 + l * 4 + e * 16, cd: 2.4 - l * .1 - e * .3 }) },
  fan: { n: '부채', p: 'magnet', d: '날아갔다 돌아오며 모두 벤다', evo: '회오리 부채', ed: '커다란 부채가 요괴를 끌어모은다',
    st: (l, e) => ({ dmg: 18 + l * 8 + e * 38, n: 1 + ((l - 1) / 2 | 0) + e * 2, cd: 1.9 - l * .1 - e * .2, r: 20 + l * 1.5 + e * 16 }) },
  tiger: { n: '호랑이 혼령', p: 'tally', d: '호랑이가 달려 나가 길목의 요괴를 모두 들이받는다', evo: '산군', ed: '커다란 산군이 잇달아 내달리며 물어뜯는다',
    st: (l, e) => ({ dmg: 25 + l * 10.5 + e * 46, n: 1 + (l > 3) + e, r: 30 + l * 2 + e * 14, cd: 3.2 - l * .16 - e * .4 }) },
  hen: { n: '수탉', p: 'millet', d: '곁을 따라다니며 요괴를 쫀다', evo: '봉황', ed: '봉황이 되어 쪼는 자리마다 불꽃이 터진다',
    st: (l, e) => ({ dmg: 19 + l * 8 + e * 54, n: 1 + (l >> 1) + e, cd: .8 - l * .05 - e * .14 }) },
  salt: { n: '소금', p: 'gat', d: '몰려 있는 곳에 뿌려 요괴를 느리게 한다', evo: '소금밭', ed: '소금이 넓게 터지고 자리에 오래 남는다',
    st: (l, e) => ({ dmg: 19 + l * 7.5 + e * 16, n: 1 + (l > 2) + (l > 5) + e, r: 54 + l * 5 + e * 22, cd: 2.1 - l * .1 - e * .3 }) },
  bow: { n: '각궁', p: 'persim', d: '가장 튼튼한 요괴를 겨눠 줄줄이 꿰뚫는다', evo: '백발백중', ed: '화살이 셋으로 갈라지고 두목에게 두 배로 박힌다',
    st: (l, e) => ({ dmg: 26 + l * 11 + e * 55, n: 1 + (l > 3) + e * 2, pierce: 3 + l + e * 8, cd: 1.7 - l * .09 - e * .2 }) },
  net: { n: '투망', p: 'mirror', d: '몰린 곳에 그물을 던져 한데 끌어모으고 묶는다', evo: '천라지망', ed: '커다란 그물이 오래 조이다가 터진다',
    st: (l, e) => ({ dmg: 18 + l * 7 + e * 26, n: 1 + (l > 3) + e, r: 72 + l * 5 + e * 24, cd: 3.4 - l * .15 - e * .4 }) },
  top: { n: '팽이', p: 'wine', d: '요괴와 요괴 사이를 튕겨 다닌다', evo: '불꽃 팽이', ed: '더 오래 튕기고, 부딪칠 때마다 불꽃이 터진다',
    st: (l, e) => ({ dmg: 7.5 + l * 3 + e * 5, n: 1 + (l > 2) + (l > 5) + e, hop: 4 + (l * 1.5 | 0) + e * 6, cd: 2 - l * .1 - e * .25 }) },
  // 아래 넷은 짝 장신구를 다른 무기와 함께 쓴다
  totem: { n: '장승', p: 'gat', d: '선 자리에 장승을 세운다. 호통을 쳐 둘레의 요괴를 때린다', evo: '천하대장군', ed: '부부 장승이 마주 서고, 둘 사이를 지나는 요괴가 크게 다친다',
    st: (l, e) => ({ dmg: 15 + l * 6 + e * 18, n: 1 + (l > 3), r: 92 + l * 7 + e * 14, cd: 5 - l * .25 - e * .5 }) },
  stars: { n: '북두칠성', p: 'censer', d: '요괴들을 별로 잇는다. 하나를 때리면 나머지도 나눠 다친다', evo: '칠성판', ed: '별자리가 둘이 되고, 사라질 때 별마다 터진다',
    st: (l, e) => ({ dmg: 16 + l * 7 + e * 26, n: 4 + (l >> 1), share: 14 + l * 2 + e * 8, cd: 5 - l * .2 - e * .6 }) },
  kite: { n: '방패연', p: 'magnet', d: '연이 크게 돌며, 팽팽한 연줄에 닿은 요괴를 벤다', evo: '가오리연 떼', ed: '연이 늘고, 서로 거꾸로 돌며 줄이 엇갈린다',
    st: (l, e) => ({ dmg: 16 + l * 7 + e * 58, n: 1 + (l > 3) + e, r: 142 + l * 10 + e * 24 }) },
  jar: { n: '항아리', p: 'pouch', d: '잡은 요괴의 혼을 모은다. 가득 차면 던져 크게 터뜨린다', evo: '혼불 항아리', ed: '터진 자리에서 혼불이 나와 요괴를 쫓아간다',
    st: (l, e) => ({ dmg: 24 + l * 9 + e * 30, need: 13 - l - e, r: 84 + l * 6 + e * 16, cd: 1.1 - l * .04 - e * .1 }) },
  deung: { n: '연등', p: 'shoe', d: '연등이 붐비는 곳으로 날아가 불꽃으로 터진다', evo: '낙화놀이', ed: '연등이 늘고, 터진 자리에 불꽃이 비처럼 쏟아진다',
    st: (l, e) => ({ dmg: 14 + l * 8.5 + e * 22, n: 1 + (l > 2) + (l > 5) + e, r: 76 + l * 5 + e * 18, cd: 2.7 - l * .13 - e * .3 }) },
  sun: { n: '해거울', p: 'mirror', d: '거울에서 긴 빛줄기가 뻗어 요괴를 쓸고 지나간다', evo: '일월경', ed: '해와 달의 빛이 사방에서 함께 쓸고, 더 길고 굵어진다',
    st: (l, e) => ({ dmg: 13 + l * 9.5 + e * 16, n: 1 + (l > 3) + e * 2, r: 290 + l * 16 + e * 70, cd: 3 - l * .14 - e * .4 }) }
};
const PASSIVES = {
  ink:     { n: '먹',     d: '피해 +10%',            s: { dmg: .1 } },
  ring:    { n: '쌍가락지', d: '투사체 +1 (2, 4단계), 피해 +4%', s: { dmg: .04 } },
  pouch:   { n: '복주머니', d: '행운 +12%, 엽전 +20%',  s: { luck: .12, gold: .2 } },
  censer:  { n: '향로',    d: '공격 범위 +9%',        s: { area: .09 } },
  shoe:    { n: '짚신',    d: '걸음 +8%',            s: { move: .08 } },
  ginseng: { n: '인삼',    d: '최대 체력 +20',        s: { hp: 20 } },
  clock:   { n: '물시계',   d: '무기 대기 시간 -7%',    s: { cd: .07 } },
  magnet:  { n: '자철석',   d: '줍는 거리 +28%, 경험치 +4%', s: { mag: .28, xp: .04 } },
  gat:     { n: '갓',     d: '받는 피해 -1.5',       s: { armor: 1.5 } },
  persim:  { n: '곶감',    d: '1초에 체력 +0.4',      s: { regen: .4 } },
  tally:   { n: '호패',    d: '치명타 확률 +6%',       s: { crit: .06 } },
  millet:  { n: '좁쌀',    d: '경험치 +8%',          s: { xp: .08 } },
  mirror:  { n: '구리거울',  d: '맞으면 둘레에 피해 25를 되돌린다', s: { mirror: 25 } },
  wine:    { n: '막걸리',   d: '체력이 낮을수록 피해가 는다 (최대 +14%)', s: { rage: .14 } },
  // 전용 보물: ch 캐릭터에게만 나온다. 장신구 칸을 차지하지 않는다. 효과는 game.js 의 treasure
  t_mudang:   { ch: 'mudang',   n: '신령 방울',  d: '요괴 25마리를 잡을 때마다 둘레에 굿이 터진다. 단계마다 더 세진다', s: {} },
  t_seonbi:   { ch: 'seonbi',   n: '용무늬 벼루', d: '공격이 7% 확률로 먹물을 묻혀 느리게 한다. 느려진 요괴에게 피해 +12%', s: { ink: 1 } },
  t_hunter:   { ch: 'hunter',   n: '사냥매',    d: '매가 2.5초마다 가장 튼튼한 요괴를 낚아챈다. 단계마다 더 세진다', s: {} },
  t_herb:     { ch: 'herb',     n: '약탕기',    d: '구슬 12개를 주울 때마다 체력 +1. 체력이 80% 넘으면 피해 +7%', s: { brew: 1 } },
  t_geomgaek: { ch: 'geomgaek', n: '용린 칼집',  d: '치명타 확률 +3%, 치명타 피해 +20%', s: { crit: .03, critd: .4 } },
  t_duri:     { ch: 'duri',     n: '도깨비감투',  d: '8초마다 잠깐 투명해져 맞지 않는다. 단계마다 0.4초씩 길어진다', s: {} },
  t_gwangdae: { ch: 'gwangdae', n: '열두 발 상모', d: '긴 끈이 둘레를 돌며 요괴를 친다. 단계마다 길고 세진다', s: {} },
  t_eobu:     { ch: 'eobu',     n: '작살',      d: '3초마다 요괴를 꿰뚫고 돌아오며 구슬을 낚아 온다. 단계마다 더 세진다', s: {} },
  t_dosa:     { ch: 'dosa',     n: '둔갑 비서', d: '몇 초마다 모든 무기가 곧바로 한 번 더 나간다. 단계마다 잦아진다', s: {} },
  t_chasa:    { ch: 'chasa',    n: '적패지',    d: '3초마다 화면에서 가장 많이 다친 요괴를 저승으로 데려간다. 단계마다 하나씩 는다', s: {} },
  t_sansin:   { ch: 'sansin',   n: '영지 지팡이', d: '4초마다 산울림이 퍼져 둘레의 요괴를 때리고 밀어낸다. 단계마다 넓고 세진다', s: {} }
};
// 더 키울 것이 없을 때 레벨업마다 고르는 끝없는 강화. i: 그림, max: 최대 횟수(없으면 끝이 없다)
const BOONS = {
  might: { n: '기세', i: 'ink',     d: '피해 +6%',      s: { dmg: .06 } },
  reach: { n: '너울', i: 'censer',  d: '공격 범위 +3%',  s: { area: .03 }, max: 10 },
  vigor: { n: '뚝심', i: 'ginseng', d: '최대 체력 +10',  s: { hp: 10 } }
};
const FORGE = .25;                       // 끝없는 밤의 두목을 잡으면 고른 무기 하나의 피해가 이만큼씩 는다
const ITEMS = { cake: ['떡', '체력 40 회복'], lode: ['지남철', '떨어진 구슬을 모두 끌어온다'], bomb: ['신기전', '화면의 요괴를 쓸어버린다'], ice: ['동장군', '요괴가 5초간 얼어붙는다'],
  ward: ['호신부', '6초간 다치지 않는다'], zeal: ['신명', '8초간 무기가 두 배로 빨라진다'], dew: ['감로수', '체력을 모두 되찾는다'],
  doll: ['허수아비', '요괴들이 6초간 허수아비를 쫓고, 끝나면 터진다'], ledger: ['저승 명부', '화면에 있는 요괴의 체력이 절반으로 준다'], orb: ['여우구슬', '10초간 잡은 요괴가 터져 곁의 요괴를 휩쓴다'], club: ['금방망이', '가까운 요괴 열이 엽전으로 바뀐다'],
  gale: ['용오름', '7초간 회오리가 돌아다니며 요괴를 빨아들인다'], tonic: ['청심환', '기술을 바로 쓰고, 12초간 세 배 빨리 찬다'],
  pearl: ['여의주', '청룡이 내려와 7초간 둘레를 휘감고 벼락을 떨어뜨린다'], moon: ['달 조각', '보름달이 떨어져 넓은 땅을 뒤흔든다'] };
// 서낭당: 멀리 나타나고, 찾아가면 셋 중 하나를 빈다. c: 바치는 것, d: 얻는 것, i: 그림. 효과와 나오는 조건은 game.js 의 WISH
const ALTAR = { first: 100, every: 110, stay: 70, dist: 1150, horde: 60, vow: .2, coins: 100 };
const WISHES = {
  awaken: { n: '피의 맹세', i: 'zeal',   c: '지금 체력의 절반',      d: '다 키운 무기 하나가 짝 없이도 각성한다' },
  train:  { n: '밤샘 수련', i: 'blade',  c: '지금 체력의 절반',      d: '무기 하나가 두 단계 오른다' },
  horde:  { n: '요괴 잔치', i: 'chest',  c: '1분간 요괴가 두 배로 몰려온다', d: '버텨 내면 보물함 셋' },
  duel:   { n: '맞대결',   i: 'club',   c: '우두머리 둘이 바로 덤빈다',  d: '잡으면 보물함을 하나씩 떨군다' },
  vow:    { n: '저주받은 힘', i: 'orb',   c: '이 판 내내 받는 피해 +20%', d: '이 판 내내 주는 피해 +20%' },
  feast:  { n: '제사상',   i: 'dew',    c: '이 판에서 모은 엽전 100개',  d: '체력을 모두 되찾고 최대 체력 +20' },
  pray:   { n: '작은 소원', i: 'bell',   c: '바칠 것 없음',         d: '체력 30 회복, 다시 뽑기 +1' }
};
// 길 잃은 혼령: 찾아서 서낭당까지 데려가면 곁을 지킨다. life: 데려가는 동안 요괴에게 닿아도 되는 횟수, save: 대신 막아 줄 때 되찾는 체력
const KID = { first: 150, every: 120, stay: 60, dist: 700, life: 3, cd: 1.1, save: .4 };
// 새 도구의 세기. 요괴의 최대 체력에 견주므로 밤이 깊어도 약해지지 않는다. tough: 두목과 우두머리에게는 이만큼만 듣는다
const DEUNG = { fly: .85, rain: 2.2, beat: .3, part: .22 }, SUN = { t: .6, sweep: 1.1, w: 15 };      // 연등: 나는 시간, 불꽃 비가 내리는 시간과 간격, 한 번에 주는 몫. 해거울: 쓰는 시간과 각도, 빛의 반폭
const TRICK = { dollT: 6, dollR: 200, doll: .4, ledger: .5, orbT: 10, orbR: 74, orb: .25, club: 10, galeT: 7, galeR: 240, gale: .05, tonicT: 12, pearlT: 7, pearl: .14, pearlBolt: .3, moonT: 1.3, moonR: 400, moon: .8, tough: { boss: .12, elite: .4 } };

// hp, 속도, 피해, 몸집, 경험치
const FOES = {
  egg:    { n: '달걀귀신', hp: 13,  v: 50, dmg: 7,  r: 15, xp: 1, k: .72 },
  wisp:   { n: '도깨비불', hp: 9,   v: 88, dmg: 6,  r: 12, xp: 1, k: .66, glow: 'glowB', fly: 1 },
  crow:   { n: '까마귀',   hp: 12,  v: 175, dmg: 8, r: 12, xp: 1, k: .7, ai: 'line', fly: 1 },
  maiden: { n: '처녀귀신', hp: 36,  v: 60, dmg: 10, r: 16, xp: 2, k: .84, fly: 1 },
  gangsi: { n: '강시',    hp: 62,  v: 72, dmg: 13, r: 17, xp: 3, k: .86, ai: 'hop' },
  broom:  { n: '빗자루귀',  hp: 48,  v: 56, dmg: 14, r: 16, xp: 3, k: .82, ai: 'dash' },
  water:  { n: '물귀신',   hp: 52,  v: 46, dmg: 11, r: 17, xp: 3, k: .84, ai: 'shoot' },
  shade:  { n: '어둑시니',  hp: 190, v: 42, dmg: 20, r: 28, xp: 8, k: .92, heavy: .3 },
  spider: { n: '왕거미',   hp: 10,  v: 96, dmg: 6,  r: 13, xp: 1, k: .62, ai: 'zig' },
  snowy:  { n: '눈각시',   hp: 50,  v: 52, dmg: 12, r: 16, xp: 3, k: .84, ai: 'shoot', fly: 1 },
  yaksha: { n: '야차',    hp: 62,  v: 64, dmg: 15, r: 17, xp: 4, k: .84, ai: 'dash', glow: 'glowR' },
  beom:   { n: '장산범',   hp: 56,  v: 66, dmg: 14, r: 18, xp: 4, k: .8, ai: 'stalk' },
  bulga:  { n: '불가사리',  hp: 230, v: 84, dmg: 12, r: 18, xp: 6, k: .72, ai: 'eat', heavy: .35 },
  // 용궁. guard: 방패가 향한 쪽에서 온 공격을 막는다
  jelly:  { n: '해파리',   hp: 10,  v: 84, dmg: 7,  r: 13, xp: 1, k: .72, glow: 'glowP', fly: 1 },
  fish:   { n: '갈치 떼',  hp: 13,  v: 190, dmg: 9, r: 12, xp: 1, k: .74, ai: 'line', fly: 1 },
  crab:   { n: '꽃게 장수', hp: 64,  v: 74, dmg: 14, r: 18, xp: 3, k: .84, ai: 'zig' },
  turtle: { n: '자라 병사', hp: 58,  v: 56, dmg: 14, r: 18, xp: 4, k: .84, ai: 'guard' },
  // 도깨비 대궐. mask: 가짜 분신을 만든다
  mask:   { n: '탈 쓴 도깨비', hp: 56, v: 68, dmg: 15, r: 17, xp: 4, k: .84, ai: 'mask' },
  lantern: { n: '초롱귀신', hp: 11, v: 82, dmg: 7,  r: 13, xp: 1, k: .74, ai: 'lamp', glow: 'glow', fly: 1 },
  statue: { n: '해태 석상', hp: 66, v: 62, dmg: 15, r: 19, xp: 3, k: .84, ai: 'stone' },
  dokkaebi: { n: '도깨비 대장', hp: 1500, v: 62, dmg: 22, r: 44, xp: 60, k: 1.15, boss: 1, heavy: 0 },
  fox:      { n: '구미호',     hp: 4600, v: 74, dmg: 24, r: 40, xp: 110, k: 1.1, boss: 1, heavy: 0, glow: 'glowR' },
  reaper:   { n: '저승사자',    hp: 10500, v: 66, dmg: 28, r: 38, xp: 170, k: 1.1, boss: 1, heavy: 0, fly: 1, glow: 'glowP' },
  imugi:    { n: '이무기',     hp: 19000, v: 118, dmg: 32, r: 42, xp: 300, k: 1.1, boss: 1, heavy: 0, fly: 1, glow: 'glowB' },
  yama:     { n: '염라대왕',   hp: 19000, v: 58, dmg: 32, r: 44, xp: 300, k: 1.15, boss: 1, heavy: 0, glow: 'glowR' },
  yongwang: { n: '용왕',      hp: 19000, v: 62, dmg: 33, r: 44, xp: 320, k: 1.15, boss: 1, heavy: 0, fly: 1, glow: 'glowB' },
  imgeum:   { n: '도깨비 임금', hp: 19000, v: 72, dmg: 34, r: 46, xp: 340, k: 1.2, boss: 1, heavy: 0, glow: 'glowR' },
  seg:      { n: '이무기', hp: 1, v: 0, dmg: 18, r: 27, xp: 0, k: 1, heavy: 0, fly: 1 },
  pot:      { n: '장독', hp: 1, v: 0, dmg: 0, r: 17, xp: 0, k: .95, heavy: 0 }
};
// 맵. swap: 이 맵에서 다른 요괴로 바뀌는 것, night: [초저녁, 한밤, 새벽] 어둠의 색
// need: 이 맵에서 12분을 버텨야 열린다. flow: 물살(방향을 바꾸며 민다), snuff: 등불이 꺼지고 요괴가 몰려온다
// hp: 요괴 체력 배수, hurt: 요괴가 주는 피해 배수(없으면 1), slip: 멈추는 힘(작을수록 미끄럽다), wind: 눈보라가 미는 속도
const MAPS = {
  field:  { n: '달빛 들판', s: '들판', lv: 1, d: '트인 들판. 첫 밤을 보내기 좋다', swap: {}, bosses: ['dokkaebi', 'fox', 'reaper', 'imugi'], hp: .5, hurt: .6, gold: 1, light: 1,
    ground: ['#34504f', ['#2f4a4c', '#3a5953', '#2b4347', '#41615a'], '#6a625f', ['#5a8272', '#243c42'], ['#e9d8b0', '#e08a7a', '#a9a4bd']], night: [[62, 40, 92], [18, 14, 54], [150, 74, 92]],
    decor: [['reed', .3], ['reed', .52], ['pine', .66], ['cairn', .75], ['grave', .85], ['lamp', .92], ['totem', 1]] },
  bamboo: { n: '안개 대숲', s: '대숲', lv: 2, need: 'field', d: '안개로 앞이 좁고, 왕거미가 떼로 기어 나온다', swap: { wisp: 'spider', water: 'broom' }, bosses: ['fox', 'dokkaebi', 'imugi', 'reaper'], hp: 1.25, gold: 1.2, light: .7, fog: 1,
    ground: ['#3c5540', ['#354c3a', '#466249', '#304537', '#4d6b4e'], '#5f5a48', ['#6f9560', '#26392e'], ['#d9cf94', '#9fc27e', '#c9b27c']], night: [[34, 62, 58], [10, 30, 36], [120, 110, 84]],
    decor: [['bamboo', .5], ['bamboo2', .72], ['reed', .84], ['cairn', .92], ['totem', 1]] },
  snow:   { n: '설산', s: '설산', lv: 3, need: 'bamboo', d: '발이 미끄럽고, 눈보라가 몰아치면 떠밀린다', swap: { water: 'snowy' }, bosses: ['dokkaebi', 'imugi', 'reaper', 'fox'], hp: .72, gold: 1.4, light: 1, slip: 3.6, wind: 40,
    ground: ['#a9b9d2', ['#9db0cc', '#b8c6dc', '#94a7c5', '#c6d2e4'], '#8fa3c0', ['#d9e4f2', '#7f93b3'], ['#ffffff', '#dfeaf8', '#8fa0bd']], night: [[58, 62, 120], [22, 28, 84], [150, 100, 130]],
    decor: [['snowpine', .4], ['ice', .62], ['cairn', .74], ['snowman', .82], ['lamp', .92], ['grave', 1]] },
  hell:   { n: '저승길', s: '저승', lv: 4, need: 'snow', d: '땅에서 불기둥이 솟고, 끝에는 염라대왕이 기다린다', swap: { broom: 'yaksha', water: 'yaksha' }, bosses: ['dokkaebi', 'reaper', 'fox', 'yama'], hp: 1.25, gold: 1.8, light: .95, erupt: 1,
    ground: ['#4c2f3d', ['#432837', '#573646', '#3a2331', '#613b48'], '#7d3a34', ['#7d4a50', '#2b1826'], ['#ff8a4c', '#c4524a', '#d9b09a']], night: [[84, 26, 44], [40, 8, 34], [150, 60, 60]],
    decor: [['deadtree', .3], ['lava', .56], ['bones', .76], ['brazier', .9], ['totem', 1]] },
  sea:    { n: '용궁', s: '용궁', lv: 5, need: 'hell', d: '물살에 떠밀리고, 방패 든 자라 병사가 길을 막는다', swap: { wisp: 'jelly', crow: 'fish', broom: 'turtle', water: 'turtle', gangsi: 'crab' }, bosses: ['dokkaebi', 'reaper', 'imugi', 'yongwang'], hp: 1.45, gold: 2.3, light: .95, wind: 62, flow: 1,
    ground: ['#2b5c78', ['#265370', '#336a85', '#214a66', '#3b7690'], '#a89a7c', ['#3f8f86', '#1f4c66'], ['#ffb0a0', '#ffe6b0', '#8fe0dc']], night: [[24, 58, 104], [8, 20, 62], [60, 110, 140]],
    decor: [['weed', .34], ['coral', .6], ['cairn', .72], ['clam', .86], ['seapost', 1]] },
  palace: { n: '도깨비 대궐', s: '대궐', lv: 6, need: 'sea', d: '등불이 꺼지면 요괴가 몰려오고, 도깨비는 가짜를 만든다', swap: { wisp: 'lantern', gangsi: 'statue', broom: 'mask', water: 'mask' }, bosses: ['dokkaebi', 'reaper', 'fox', 'imgeum'], hp: 1.35, gold: 3, light: 1, snuff: 1,
    ground: ['#575068', ['#4e4860', '#625a74', '#464058', '#6b627c'], '#3f394f', ['#6f6784', '#38324a'], ['#d8b45c', '#b8506a', '#7f9fc4'], 1], night: [[70, 34, 84], [20, 8, 44], [150, 80, 90]],
    decor: [['column', .34], ['cheong', .6], ['haetae', .78], ['jars', .9], ['totem', 1]] }
};
const LEVELS = ['', '보통', '조금 어려움', '어려움', '매우 어려움', '지옥', '악몽'];
// 처음 만나면 알려 주는 말
const MEET = { beom: ['장산범', '모습을 감추고 다가와 덮친다'], turtle: ['자라 병사', '앞은 방패로 막는다. 뒤로 돌아가 치자'], mask: ['탈 쓴 도깨비', '흐릿한 가짜를 만든다. 가짜는 한 대면 사라진다'],
  lantern: ['초롱귀신', '등불이 꺼지면 빨라진다'], statue: ['해태 석상', '돌처럼 멈췄다가 다가가면 달려든다'] };
const SHIELD = { cut: .3, turn: .85, over: ['bolt', 'fire', 'salt', 'skill', 'env', 'bomb'] };   // 방패: 막으면 피해가 cut 배, turn: 1초에 도는 각도, over: 못 막는 공격
const STONE = { t: 5, near: 200, wake: .5, rush: 1.1, v: 270, cut: .5 };   // 해태 석상: 멈춰 있는 시간, 깨어나는 거리, 깨는 시간, 돌진하는 시간과 속도, 돌일 때 받는 피해 배수
const FAKE = { t: 5, max: 24 };   // 가짜 분신: 남아 있는 시간, 한꺼번에 있을 수 있는 수
const DARK = 7;                  // 등불이 꺼져 있는 시간
const BOSS_SLOT = { hp: [1500, 4600, 10500, 19000], dmg: [22, 24, 28, 32], xp: [60, 110, 170, 300] };   // 3, 6, 9, 11분 두목의 세기
// 불가사리: 구슬과 엽전을 먹고 자란다. max: 이만큼 먹으면 다 자란다, back: 잡으면 먹은 경험치를 이 배로 토해 낸다
const EATER = { max: 40, back: 1.5, coins: 3 };
// 30초마다: [유지할 마릿수, 초당 등장, {종류: 비중}]
const WAVES = [
  [16, 1.5, { egg: 1 }], [28, 2, { egg: 4, wisp: 1 }], [36, 2.6, { egg: 3, wisp: 3 }], [44, 3, { egg: 3, wisp: 1, maiden: 2 }],
  [54, 3.4, { wisp: 3, maiden: 3 }], [58, 3.6, { egg: 4, maiden: 2, broom: 1 }], [62, 3.8, { maiden: 3, broom: 2 }], [78, 4.6, { wisp: 5, gangsi: 2 }],
  [74, 4.4, { egg: 3, gangsi: 3 }], [78, 4.6, { gangsi: 2, beom: 1, maiden: 3 }], [84, 5, { broom: 2, water: 1, wisp: 4 }], [92, 5.2, { gangsi: 3, maiden: 3, water: 1 }],
  [108, 6, { gangsi: 3, broom: 2, beom: 1, shade: .4 }], [124, 7, { wisp: 6, maiden: 3, shade: .6 }], [128, 7, { gangsi: 3, water: 2, shade: .8 }], [140, 7.600, { broom: 2, beom: 1.5, maiden: 4, shade: .8 }],
  [150, 8, { gangsi: 4, water: 2, shade: 1 }], [160, 8.500, { wisp: 5, broom: 2, beom: 1.5, shade: 1.300 }], [168, 9, { maiden: 4, gangsi: 4, shade: 1.500 }], [178, 9.500, { gangsi: 4, water: 2, shade: 2 }],
  [190, 10, { broom: 3, beom: 2, gangsi: 3, shade: 2 }], [200, 11, { maiden: 4, water: 2, shade: 3 }], [210, 11, { gangsi: 4, broom: 3, shade: 3 }], [220, 12, { gangsi: 3, maiden: 3, water: 1.5, beom: 1.5, shade: 4 }]
];
const EVENTS = [
  [60, 'elite', 'egg'], [90, 'crows'], [120, 'ring', 'egg'], [150, 'elite', 'maiden'], [180, 'boss', 'dokkaebi'], [205, 'eater'], [225, 'crows'], [240, 'elite', 'gangsi'], [275, 'ring', 'wisp'],
  [318, 'elite', 'broom'], [330, 'eater'], [342, 'crows'], [360, 'boss', 'fox'], [410, 'ring', 'maiden'], [430, 'elite', 'water'], [450, 'eater'], [465, 'crows'], [490, 'elite', 'gangsi'], [520, 'ring', 'gangsi'],
  [540, 'boss', 'reaper'], [575, 'eater'], [580, 'crows'], [600, 'elite', 'shade'], [630, 'ring', 'broom'], [660, 'boss', 'imugi'], [690, 'elite', 'shade']
];
// 저승 계약: 판을 시작할 때 값을 내고 PACT_N 장까지 든다. 그 판에만 듣고 사라진다. g: 얻는 것, p: 대가, c: 값, s: 더하는 능력치. 나머지 효과는 game.js 의 pact()
const PACT_N = 3;
const PACTS = {
  rope:   { n: '외줄',         i: 'zeal',   g: '무기를 30% 더 빨리 쓴다',          p: '받는 피해 +25%',              c: 30,  s: { cd: .3 } },
  mark:   { n: '요괴의 표적',    i: 'club',   g: '엽전 두 배, 경험치 +30%',          p: '요괴가 1.5배로 몰려온다',        c: 100,  s: { xp: .3 } },
  blood:  { n: '피의 계약',     i: 'bomb',   g: '피해 +50%',                     p: '최대 체력 -35%',         c: 60,  s: { dmg: .5 } },
  hunger: { n: '굶주린 칼',     i: 'blade',  g: '요괴를 잡을 때마다 체력 회복',        p: '다른 방법으로는 거의 회복하지 못한다', c: 90,  s: {} },
  pawn:   { n: '저당 잡힌 목숨', i: 'ledger', g: '쓰러져도 두 번 일어난다',            p: '일어날 때마다 최대 체력 절반',     c: 120, s: {} },
  lone:   { n: '독불장군',      i: 'bow',    g: '피해 +20%',                     p: '무기를 셋까지만 가진다',          c: 120, s: { dmg: .2 } }
};
const PACT = { hurt: 1.25, crowd: 1.5, gold: 2, hp: .65, feed: .06, lives: 2, pawn: .5, slots: 3 };
// 없어진 성황당 강화의 값. 산 사람에게 쓴 엽전을 돌려줄 때만 쓴다 (game.js)
const OLD_PACT = { rope: 150, mark: 300, blood: 500, hunger: 800, pawn: 1200, lone: 1500 };      // 계약을 평생 쓰게 팔던 때의 값
const OLD_SHRINE = { dmg: 60, hp: 50, move: 80, gold: 70, xp: 90, reroll: 60, skill: 80, revive: 500 };
// 이름이 괜찮으면 빈 글자, 아니면 고칠 점. 서버의 game_join 도 같은 규칙으로 막는다
const tidyName = s => String(s || '').normalize('NFC').replace(/\s+/g, ' ').trim();
function nameError(s) {
  const n = tidyName(s), many = re => (n.match(re) || []).length;
  if (!n) return '순위표에 올릴 이름을 적어 주세요';
  if (/[ㄱ-ㅎㅏ-ㅣ]/.test(n)) return '자음이나 모음만 쓴 글자는 안 돼요. 완성된 글자로 적어 주세요';
  if (/[^가-힣a-z0-9 ]/i.test(n)) return '이름에는 한글, 영어, 숫자만 쓸 수 있어요';
  if (n.length > 10) return '이름은 10자까지 쓸 수 있어요';
  if (many(/[가-힣]/g) < 2 && many(/[a-z]/gi) < 3) return '한글은 2자, 영어는 3자 이상 적어 주세요';
  if (/^(.)\1{2,}$/.test(n.toLowerCase().replace(/ /g, ''))) return '같은 글자만 되풀이한 이름은 쓸 수 없어요';
  return '';
}
