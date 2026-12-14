import type { PolishPreset, SupportedLangCode, TranslationTone } from "../types/studio";

export interface LanguageMeta {
  code: SupportedLangCode;
  name: string;
  nativeName: string;
  dir: "ltr" | "rtl";
  fontClass: string;
  placeholder: string;
  sampleTranslate: string;
  samplePolish: string;
}

export const LANGUAGES: LanguageMeta[] = [
  {
    code: "en",
    name: "English",
    nativeName: "English",
    dir: "ltr",
    fontClass: "",
    placeholder: "Write or paste English text here...",
    sampleTranslate:
      "Morning light filtered through the café window as we sketched out the autumn edition—warm, unhurried, and built for thoughtful conversation.",
    samplePolish:
      "hi team i just wanted to follow up quick on yesterdays meeting we really need to finalize the launch timeline before friday so everyone know what there working on. please send me youre updates when u get a chance thanks!",
  },
  {
    code: "zh",
    name: "Mandarin",
    nativeName: "中文",
    dir: "ltr",
    fontClass: "font-cjk",
    placeholder: "在此输入或粘贴简体中文内容...",
    sampleTranslate:
      "清晨的阳光透过咖啡馆的玻璃窗洒在木桌上，我们一边品尝手冲咖啡，一边讨论今年秋季刊的排版与故事。",
    samplePolish:
      "关于下周的项目汇报我大概整理了一下，但是时间安排方面好像还不够明确，大家如果有什么想法的话请尽快发给我我好统一修改然后发给领导看。",
  },
  {
    code: "ur",
    name: "Urdu",
    nativeName: "اردو",
    dir: "rtl",
    fontClass: "font-urdu",
    placeholder: "یہاں اردو متن لکھیں یا پیسٹ کریں...",
    sampleTranslate:
      "صبح کی ہلکی دھوپ کیفے کی کھڑکی سے اندر آ رہی تھی اور ہم تازہ کافی کی خوشبو کے ساتھ نئے ادبی شمارے پر گفتگو کر رہے تھے۔",
    samplePolish:
      "سلام کل کی میٹنگ کے بعد میں نے رپورٹ تیار کر لی ہے مگر ابھی اس میں کچھ تاریخیں درست کرنی باقی ہے برائے مہربانی اپنی رائے جلدی بھیج دیں تاکہ ہم وقت پر جمع کروا سکے۔",
  },
  {
    code: "ga",
    name: "Irish",
    nativeName: "Gaeilge",
    dir: "ltr",
    fontClass: "",
    placeholder: "Scríobh nó greamaigh téacs Gaeilge anseo...",
    sampleTranslate:
      "Bhí solas bog na maidine ag taitneamh trí fhuinneog an chaifé agus muid ag plé na scéalta úra don eagrán nua.",
    samplePolish:
      "Dia duit tá mé ag scríobh chugat faoin gcruinniú a bhí againn inné caithfidh muid an plean oibre a chríochnú roimh Déardaoin mar sin seol do nótaí chugam chomh luath is féidir le do thoil.",
  },
  {
    code: "de",
    name: "German",
    nativeName: "Deutsch",
    dir: "ltr",
    fontClass: "",
    placeholder: "Deutschen Text hier eingeben oder einfügen...",
    sampleTranslate:
      "Das weiche Morgenlicht fiel durch das Fenster des Cafés, während wir bei einer Tasse Espresso die Ideen für die nächste Ausgabe ordneten.",
    samplePolish:
      "hallo zusammen ich wollte kurz nachfragen wegen dem projekt plan für nächste woche weil wir noch ein paar punkte klären müssen bitte schickt mir eure rückmeldung bis freitag danke euch!",
  },
  {
    code: "ko",
    name: "Korean",
    nativeName: "한국어",
    dir: "ltr",
    fontClass: "font-cjk",
    placeholder: "여기에 한국어 텍스트를 입력하거나 붙여넣으세요...",
    sampleTranslate:
      "아침 햇살이 카페 창문을 통해 부드럽게 스며드는 동안, 우리는 따뜻한 커피를 마시며 새 계절호의 방향을 차분히 이야기했습니다.",
    samplePolish:
      "안녕하세요 어제 회의했던 내용 정리해서 공유드리는데요 아직 일정 부분이 조금 애매해서 다들 확인해보시고 수정할거 있으면 오늘 오후까지 말씀해주시면 감사하겠습니다.",
  },
  {
    code: "ru",
    name: "Russian",
    nativeName: "Русский",
    dir: "ltr",
    fontClass: "",
    placeholder: "Введите или вставьте текст на русском языке...",
    sampleTranslate:
      "Утренний свет мягко ложился на деревянный стол кофейни, пока мы неспешно обсуждали оформление осеннего выпуска.",
    samplePolish:
      "привет коллеги хотел уточнить по поводу сроков сдачи отчёта на этой неделе у нас там ещё пара цифр не сходится пришлите пожалуйста свои правки до вечера чтобы я всё собрал.",
  },
];

export const LANGUAGE_MAP: Record<SupportedLangCode, LanguageMeta> = LANGUAGES.reduce(
  (acc, lang) => {
    acc[lang.code] = lang;
    return acc;
  },
  {} as Record<SupportedLangCode, LanguageMeta>
);

export const TONE_OPTIONS: Array<{
  id: TranslationTone;
  label: string;
  caption: string;
}> = [
  {
    id: "natural",
    label: "Natural / Everyday",
    caption: "Idiomatic, balanced, fluent phrasing",
  },
  {
    id: "formal",
    label: "Formal / Professional",
    caption: "Polite, composed, executive register",
  },
  {
    id: "casual",
    label: "Casual / Friendly",
    caption: "Warm, relaxed, conversational voice",
  },
];

export const POLISH_PRESETS: Array<{
  id: PolishPreset;
  label: string;
  caption: string;
}> = [
  {
    id: "grammar",
    label: "Grammar & Punctuation Fix",
    caption: "Fixes spelling, grammar & punctuation while keeping your exact wording",
  },
  {
    id: "flow",
    label: "Smooth & Natural Flow",
    caption: "Refines clarity, sentence rhythm & effortless readability",
  },
  {
    id: "executive",
    label: "Professional & Executive",
    caption: "Elevates tone for emails, memos & formal publishing",
  },
];

export function getTextStats(text: string): { chars: number; words: number } {
  const trimmed = text.trim();
  if (!trimmed) {
    return { chars: 0, words: 0 };
  }
  const chars = text.length;
  // Count CJK characters individually plus whitespace-delimited tokens for alphabetic/Urdu scripts
  const cjkMatches = trimmed.match(/[\u4e00-\u9fff\u3400-\u4dbf\uac00-\ud7af]/g) || [];
  const nonCjk = trimmed.replace(/[\u4e00-\u9fff\u3400-\u4dbf\uac00-\ud7af]/g, " ").trim();
  const nonCjkWords = nonCjk ? nonCjk.split(/\s+/).filter(Boolean).length : 0;
  return {
    chars,
    words: cjkMatches.length + nonCjkWords,
  };
}

export function isRtlScript(text: string): boolean {
  return /[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/.test(text);
}
