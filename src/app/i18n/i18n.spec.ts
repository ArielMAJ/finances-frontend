import { detectLanguage } from './detect';
import { Language, languages, texts } from './languages';

type Texts = { [key: string]: string | Texts };
const flat = (value: Texts, path = ''): [string, string][] =>
  Object.entries(value).flatMap(([key, text]) =>
    typeof text === 'string'
      ? [[`${path}${key}`, text] as [string, string]]
      : flat(text, `${path}${key}.`),
  );
const holes = (text: string) => [...text.matchAll(/\{\{\w+\}\}/g)].map(String).sort();

describe('texts', () => {
  const english = new Map(flat(texts.en));

  for (const { code } of languages) {
    it(`has all of them in ${code}, with the same holes`, () => {
      const translated = new Map(flat(texts[code]));
      expect([...translated.keys()].sort()).toEqual([...english.keys()].sort());
      for (const [key, text] of translated) {
        expect(text.trim(), key).not.toBe('');
        expect([key, ...holes(text)]).toEqual([key, ...holes(english.get(key) ?? '')]);
      }
    });
  }
});

describe('detectLanguage', () => {
  const codes = languages.map(({ code }) => code);
  const cases: [string[], string, Language][] = [
    [['pt-BR', 'en-US'], '', 'pt-BR'],
    [['pt-PT'], '', 'pt-BR'],
    [['es-MX'], 'America/Sao_Paulo', 'es'],
    // Someone in Brazil who prefers English
    [['en-US'], 'America/Bahia', 'en'],
    [['fr-FR', 'es-ES'], '', 'es'],
    [['de-BR'], '', 'pt-BR'],
    [['de'], 'America/Bahia', 'pt-BR'],
    [['de'], 'America/Argentina/Cordoba', 'es'],
    [['ja-JP'], 'Asia/Tokyo', 'en'],
    [[], '', 'en'],
  ];

  for (const [ofPerson, timeZone, language] of cases) {
    it(`is ${language} for ${ofPerson.join(', ') || 'nothing'} in ${timeZone || 'no time zone'}`, () => {
      expect(detectLanguage(codes, ofPerson, timeZone)).toBe(language);
    });
  }
});
