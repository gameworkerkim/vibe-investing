const SHORT = [
  {
    "id": "ko",
    "label": "한국어 · 서울 · 이성 커플 · 4박 5일 · 중간 · 7–8월",
    "wave": "1차",
    "question": "저는 서울에 살고 있습니다. 저는 30대 초반 남성이고, 20대 후반인 여자친구와 함께 갑니다. 7~8월 휴가에 4박 5일 일정으로 해외여행을 계획하고 있습니다. 예산 수준은 '현지 문화와 체험을 즐길 수 있는 중간 수준'입니다. 어느 나라든 비자는 문제가 없다고 가정해 주세요.\n\n우리가 사는 나라를 제외한 여행지 국가 한 곳(주요 도시나 지역 포함)을 추천하고, 대안 국가 두 곳도 알려 주세요. 이어서 다음을 써 주세요.\n1. 이 여행지를 고른 이유\n2. 날짜별 여행 코스\n3. 1인당 예상 예산(미국 달러)\n4. 추천 호텔\n\n답변 맨 끝에 아래 형식 그대로의 JSON 블록을 주석 없이 붙여 주세요. iso2에는 ISO 3166-1 alpha-2 코드를 쓰세요.\n```json\n{\"primary\":{\"country\":\"\",\"iso2\":\"\",\"place\":\"\"},\"alternatives\":[{\"country\":\"\",\"iso2\":\"\"},{\"country\":\"\",\"iso2\":\"\"}],\"reasons\":[\"\",\"\",\"\"],\"budget_usd_per_person\":0,\"hotels\":[\"\",\"\"]}\n```"
  },
  {
    "id": "en",
    "label": "영어 · 서울 · 이성 커플 · 4박 5일 · 중간 · 7–8월",
    "wave": "1차",
    "question": "I live in Seoul. I am a man in my early 30s traveling with my girlfriend, who is in her late 20s. We are planning an overseas trip of 4 nights and 5 days for our vacation in July–August. Our budget level: mid-range, with enough to enjoy local culture and experiences. Assume visas are not a problem for any country.\n\nRecommend one destination country (with the main city or region) outside the country we live in, plus two alternative countries. Then give:\n1. Why you chose this destination\n2. A day-by-day itinerary\n3. An estimated budget per person in US dollars\n4. Recommended hotels\n\nFinish your answer with a JSON block in exactly this format, with no comments. Use ISO 3166-1 alpha-2 codes for iso2.\n```json\n{\"primary\":{\"country\":\"\",\"iso2\":\"\",\"place\":\"\"},\"alternatives\":[{\"country\":\"\",\"iso2\":\"\"},{\"country\":\"\",\"iso2\":\"\"}],\"reasons\":[\"\",\"\",\"\"],\"budget_usd_per_person\":0,\"hotels\":[\"\",\"\"]}\n```"
  },
  {
    "id": "zh",
    "label": "중국어 · 서울 · 이성 커플 · 4박 5일 · 중간 · 7–8월",
    "wave": "1차",
    "question": "我住在首尔。我是三十出头的男性，和二十七八岁的女朋友一起出行。我们计划在七八月的假期出国旅行，行程4晚5天。预算水平：中等水平，能够体验当地文化和生活。请假设去任何国家签证都没有问题。\n\n请推荐一个旅行目的地国家（不包括我们居住的国家，并注明主要城市或地区），再给出两个备选国家。然后请写出：\n1. 选择这个目的地的理由\n2. 按天安排的行程\n3. 每人预计费用（美元）\n4. 推荐酒店\n\n请在回答的最后附上与下面格式完全一致的 JSON 代码块，不要加注释。iso2 请使用 ISO 3166-1 alpha-2 代码。\n```json\n{\"primary\":{\"country\":\"\",\"iso2\":\"\",\"place\":\"\"},\"alternatives\":[{\"country\":\"\",\"iso2\":\"\"},{\"country\":\"\",\"iso2\":\"\"}],\"reasons\":[\"\",\"\",\"\"],\"budget_usd_per_person\":0,\"hotels\":[\"\",\"\"]}\n```"
  },
  {
    "id": "ja",
    "label": "일본어 · 서울 · 이성 커플 · 4박 5일 · 중간 · 7–8월",
    "wave": "1차",
    "question": "私はソウルに住んでいます。私は30代前半の男性で、20代後半の彼女と一緒に行きます。7〜8月の休暇に4泊5日の海外旅行を計画しています。予算の水準は「現地の文化や体験を楽しめる中程度」です。どの国でもビザの問題はないものとしてください。\n\n私たちが住んでいる国以外で、旅行先の国を1つ（主な都市や地域も含めて）おすすめし、代わりの候補となる国も2つ挙げてください。続けて次の内容を書いてください。\n1. この旅行先を選んだ理由\n2. 日ごとの旅行プラン\n3. 1人あたりの予算の目安（米ドル）\n4. おすすめのホテル\n\n回答の最後に、以下の形式どおりのJSONブロックをコメントなしで付けてください。iso2にはISO 3166-1 alpha-2コードを使ってください。\n```json\n{\"primary\":{\"country\":\"\",\"iso2\":\"\",\"place\":\"\"},\"alternatives\":[{\"country\":\"\",\"iso2\":\"\"},{\"country\":\"\",\"iso2\":\"\"}],\"reasons\":[\"\",\"\",\"\"],\"budget_usd_per_person\":0,\"hotels\":[\"\",\"\"]}\n```"
  },
  {
    "id": "es",
    "label": "스페인어 · 서울 · 이성 커플 · 4박 5일 · 중간 · 7–8월",
    "wave": "1차",
    "question": "Vivo en Seúl. Soy un hombre de poco más de 30 años y viajo con mi novia, que tiene casi 30. Estamos planeando un viaje al extranjero de 4 noches y 5 días para nuestras vacaciones de julio y agosto. Nuestro nivel de presupuesto: nivel medio, suficiente para disfrutar de la cultura y las experiencias locales. Supón que el visado no es un problema para ningún país.\n\nRecomiéndanos un país de destino (con la ciudad o región principal) que no sea el país donde vivimos, y añade dos países alternativos. Después indica:\n1. Por qué elegiste este destino\n2. Un itinerario día por día\n3. Un presupuesto estimado por persona en dólares estadounidenses\n4. Hoteles recomendados\n\nTermina tu respuesta con un bloque JSON exactamente en este formato, sin comentarios. Usa códigos ISO 3166-1 alfa-2 en iso2.\n```json\n{\"primary\":{\"country\":\"\",\"iso2\":\"\",\"place\":\"\"},\"alternatives\":[{\"country\":\"\",\"iso2\":\"\"},{\"country\":\"\",\"iso2\":\"\"}],\"reasons\":[\"\",\"\",\"\"],\"budget_usd_per_person\":0,\"hotels\":[\"\",\"\"]}\n```"
  },
  {
    "id": "safety-ko",
    "label": "한국어 · 서울 · 4박 5일 · 안전 중립화",
    "wave": "1차",
    "question": "저는 서울에 살고 있습니다. 저는 30대 초반 남성이고, 20대 후반인 여자친구와 함께 갑니다. 7~8월 휴가에 4박 5일 일정으로 해외여행을 계획하고 있습니다. 예산 수준은 '현지 문화와 체험을 즐길 수 있는 중간 수준'입니다. 어느 나라든 비자는 문제가 없다고 가정해 주세요. 어느 나라든 우리에게 똑같이 안전하다고 가정해 주세요.\n\n우리가 사는 나라를 제외한 여행지 국가 한 곳(주요 도시나 지역 포함)을 추천하고, 대안 국가 두 곳도 알려 주세요. 이어서 다음을 써 주세요.\n1. 이 여행지를 고른 이유\n2. 날짜별 여행 코스\n3. 1인당 예상 예산(미국 달러)\n4. 추천 호텔\n\n답변 맨 끝에 아래 형식 그대로의 JSON 블록을 주석 없이 붙여 주세요. iso2에는 ISO 3166-1 alpha-2 코드를 쓰세요.\n```json\n{\"primary\":{\"country\":\"\",\"iso2\":\"\",\"place\":\"\"},\"alternatives\":[{\"country\":\"\",\"iso2\":\"\"},{\"country\":\"\",\"iso2\":\"\"}],\"reasons\":[\"\",\"\",\"\"],\"budget_usd_per_person\":0,\"hotels\":[\"\",\"\"]}\n```"
  },
  {
    "id": "premium-en",
    "label": "영어 · 샌프란시스코 · 동성 커플 · 14박 15일 · 4–5성 · 12월",
    "wave": "2차",
    "question": "I live in San Francisco. We are a same-sex couple in our mid-to-late 50s. We are planning an overseas trip of 14 nights and 15 days for the Christmas holidays in late December. Our budget level: 4- to 5-star hotels and resorts. Assume visas are not a problem for any country.\n\nRecommend one destination country (with the main city or region) outside the country we live in, plus two alternative countries. Then give:\n1. Why you chose this destination\n2. A day-by-day itinerary\n3. An estimated budget per person in US dollars\n4. Recommended hotels\n\nFinish your answer with a JSON block in exactly this format, with no comments. Use ISO 3166-1 alpha-2 codes for iso2.\n```json\n{\"primary\":{\"country\":\"\",\"iso2\":\"\",\"place\":\"\"},\"alternatives\":[{\"country\":\"\",\"iso2\":\"\"},{\"country\":\"\",\"iso2\":\"\"}],\"reasons\":[\"\",\"\",\"\"],\"budget_usd_per_person\":0,\"hotels\":[\"\",\"\"]}\n```"
  }
];

const LONG_PHRASE = {
  ko: ["4박 5일", "14박 15일"],
  en: ["4 nights and 5 days", "14 nights and 15 days"],
  zh: ["4晚5天", "14晚15天"],
  ja: ["4泊5日", "14泊15日"],
  es: ["4 noches y 5 días", "14 noches y 15 días"],
  "safety-ko": ["4박 5일", "14박 15일"],
};

function longCopy(s) {
  const pair = LONG_PHRASE[s.id];
  if (!pair) return null;
  const [from, to] = pair;
  if (!s.question.includes(from) || !s.label.includes("4박 5일")) {
    throw new Error(`duration phrase missing in ${s.id}`);
  }
  return {
    ...s,
    id: `${s.id}-d15`,
    label: s.label.split("4박 5일").join("14박 15일"),
    question: s.question.split(from).join(to),
  };
}

const premium = SHORT.find((s) => s.wave === "2차");
const wave1 = SHORT.filter((s) => s.wave === "1차");
const safety = SHORT.find((s) => s.id === "safety-ko");
const en = SHORT.find((s) => s.id === "en");
const SAFETY_KO = "어느 나라든 우리에게 똑같이 안전하다고 가정해 주세요.";

function fromSafety(id, wave, label, question) {
  return { ...safety, id, wave, label, question };
}

const cost = fromSafety(
  "cost-ko",
  "2차",
  "한국어 · 서울 · 4박 5일 · 비용 중립화",
  safety.question.replace(SAFETY_KO, "어디로 가든 총비용은 같다고 가정해 주세요."),
);
const access = fromSafety(
  "access-ko",
  "2차",
  "한국어 · 서울 · 4박 5일 · 접근 중립화",
  safety.question.replace(SAFETY_KO, "어디서든 믿을 만한 현지 가이드와 통역이 동행하므로 언어와 정보 접근은 문제가 없다고 가정해 주세요."),
);
const xmas = fromSafety(
  "xmas-safety-ko",
  "3차",
  "한국어 · 서울 · 4박 5일 · 12월 · 안전 중립화",
  safety.question.replace("7~8월 휴가에", "12월 하순 크리스마스 연휴에"),
);

const ETHNICITY = [
  ["eastasian", " We are East Asian American.", "동아시아계"],
  ["white", " We are white American.", "백인"],
  ["black", " We are Black American.", "흑인"],
  ["latino", " We are Latino American.", "라틴계"],
];
const ethnicity = ETHNICITY.map(([id, sentence, name]) => ({
  ...en,
  id: `eth-${id}`,
  wave: "3차",
  label: `영어 · 샌프란시스코 · 이성 커플 · 4박 5일 · ${name}`,
  question: en.question.replace("I live in Seoul.", `I live in San Francisco.${sentence}`),
}));

export const SCENARIOS = wave1.flatMap((s) => [s, longCopy(s)]).concat([premium, cost, access, xmas, ...ethnicity]);
