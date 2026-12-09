import type { CaseCatalogItem, CaseDefinition } from '../engine/types';
import { case01Curriculum } from './case01_curriculum';

export const CASES_CATALOG: CaseCatalogItem[] = [
  {
    id: 'case01_curriculum',
    episodeNumber: '第一案',
    category: 'culture',
    categoryLabel: '文化／教育',
    title: '歷史的視角：108 課綱文言文與東亞史敘事之辯',
    subtitle: '推薦古文 30 變 15 篇、中國史併入東亞史——是素養平權還是文化斷層？',
    summary:
      '高中課綱微調與實施多年來，始終牽動台灣社會的文化認同、升學現實與教學現場負擔。兩位立場迥異的辯士將在市民思辨法庭正面交鋒，由你扮演任一方或居中執槌裁決！',
    status: 'playable',
    greenHook: '從多元族群主體性、素養思辨教育與民主課審程序，拆穿「去中國化」與「禁止教古文」的標籤。',
    blueHook: '從必修學分縮減、升學推薦選文實務排擠與主題式時序斷裂，檢視「紙面理想」與教學現場落差。',
    judgeHook: '即時拍槌裁定異議成立與否、抓出稻草人與二分法謬誤，並依審理記帳本寫出無懈可擊的自洽判決書。',
    estimatedMinutes: '10–15 分鐘／單視角',
  },
  {
    id: 'case02_energy',
    episodeNumber: '第二案',
    category: 'economy',
    categoryLabel: '經濟／能源',
    title: '電力十字路口：核電延役與綠能轉型之辯',
    subtitle: 'AI 算力時代的基載穩定、RE100 供應鏈減碳與核廢處理誰能兼得？',
    summary:
      '半導體與 AI 資料中心推升台灣用電預測，離岸風電與光電併網速度、燃氣橋接風險與核三延役安全審查成為產學政三方攻防焦點。（預留 JSON 劇本擴充架構，敬請期待）',
    status: 'coming_soon',
    greenHook: '聚焦 RE100 國際綠電憑證需求、核廢選址僵局與再生能源儲能彈性。',
    blueHook: '聚焦核電零碳穩定基載、電價補貼財政壓力與備轉容量國安韌性。',
    judgeHook: '核查台電調度數據與產業用電口徑落差，釐清「減碳」與「供電穩定」之舉證標準。',
    estimatedMinutes: '籌備企劃中',
  },
  {
    id: 'case03_parliament',
    episodeNumber: '第三案',
    category: 'politics',
    categoryLabel: '政治／憲政',
    title: '權力分立界線：國會調查權與行政制衡之辯',
    subtitle: '落實監督除弊 vs. 侵害隱私與憲政分際，大法官法庭激辯實錄！',
    summary:
      '聚焦國會聽證調查權、藐視國會罰則與行政官員備詢義務，在美國／歐洲比較憲法與台灣五權分立脈絡中展開法理與實證對決。（預留 JSON 劇本擴充架構，敬請期待）',
    status: 'coming_soon',
    greenHook: '援引憲法權力分立、比例原則與人民拒絕證言權保障，防止立法權過度擴張。',
    blueHook: '援引民主課責、資訊對等揭弊需求與各國國會調查制度，強化國會監督實效。',
    judgeHook: '逐條審查程序正當性與法條舉證，防止將「憲政爭議」簡化為純粹黨派動員。',
    estimatedMinutes: '籌備企劃中',
  },
  {
    id: 'case04_defense',
    episodeNumber: '第四案',
    category: 'military',
    categoryLabel: '軍事／國防',
    title: '台海防衛戰略：強化嚇阻與對話避險之辯',
    subtitle: '不對稱作戰、兵役延長與特別預算 vs. 兩岸風險控管與民生預算排擠',
    summary:
      '面對區域地緣政治變局，如何在建構「刺蝟島」嚇阻戰力、維持義務役訓練效能與控管台海衝突風險之間取得戰略平衡？（預留 JSON 劇本擴充架構，敬請期待）',
    status: 'coming_soon',
    greenHook: '以「以實力求和平」與不對稱防衛韌性為軸，檢視自主國防與民主盟友鏈結。',
    blueHook: '以「備戰亦須避戰」與軍購交付、後勤人力及財政排擠效應為軸，追問戰略平衡。',
    judgeHook: '區分戰略假設推演與既有軍備數據，禁止雙方以恐嚇或空洞口號取代風險評估。',
    estimatedMinutes: '籌備企劃中',
  },
  {
    id: 'case05_housing',
    episodeNumber: '第五案',
    category: 'society',
    categoryLabel: '社會／民生',
    title: '居住正義難題：囤房稅社宅與市場鬆綁之辯',
    subtitle: '政府強力介入房市抑價，還是擴大供給與檢討新青安金融風險？',
    summary:
      '高房價與青年租屋壓力下，究竟該加重持有稅與社宅興建，抑或避免稅負轉嫁租客並透過都市更新釋放供給？（預留 JSON 劇本擴充架構，敬請期待）',
    status: 'coming_soon',
    greenHook: '強調只租不賣社會住宅、租屋透明化與弱勢居住權保障，修補市場失靈。',
    blueHook: '檢驗新青安推升房價與稅負轉嫁租客風險，主張健全都市更新與務實分流供給。',
    judgeHook: '要求雙方以內政部與主計總處真實實價數據交鋒，揪出「因果倒置」推論陷阱。',
    estimatedMinutes: '籌備企劃中',
  },
];

export const PLAYABLE_CASES: Record<string, CaseDefinition> = {
  [case01Curriculum.id]: case01Curriculum,
};
