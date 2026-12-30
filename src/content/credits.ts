import { FILMOGRAPHY } from './filmography';

type Link = [name: string, url: string];

const BEYOND_THE_SCREEN: [year: string, text: string][] = [
  ['2025-yildan', '«Bemalol» podkasti, Laziz Hamidov va Saadulla Abdullayev bilan'],
  ['2025-yildan', 'Gazeta.uz nashridagi «Kinotavsiya» loyihasi muallifi'],
  ['2024', 'XVI Toshkent xalqaro kinofestivali, qisqa metrajli filmlarni saralash hayʼati aʼzosi'],
  ['2024', 'TAF!24 reklama festivali, xalqaro hakamlar hayʼati aʼzosi'],
  ['2021', 'UNESCOning «Markaziy Osiyoning zamonaviy kinosi» turkumidagi intervyu qahramoni'],
  ['2020', 'Sanʼat va madaniyat instituti talabalari uchun kino dramaturgiyasi boʻyicha videodars'],
  [
    '2010',
    'YouTube kanali ochildi. 2026-yil 24-dekabr holatiga koʻra 783 ming obunachi bor, videolar 465 mln marta koʻrilgan',
  ],
];

const CONTACT: Link = ['Telegram, @bnutfilloyev', 'https://t.me/bnutfilloyev'];

const SOURCES: Link[] = [
  ['YouTube, @SarvarKarimov', 'https://www.youtube.com/@SarvarKarimov'],
  ['Gazeta.uz', 'https://www.gazeta.uz/oz/2026/11/18/kinotavsiya/'],
  [
    'Daryo',
    'https://daryo.uz/2026/01/13/oldirilgan-tovuqlar-qogozda-yoqotilgan-inventar-va-memga-aylangan-sher-sehrli-qalpoqcha-filmi-haqidagi-qiziqarli-faktlar/',
  ],
  [
    'Kun.uz',
    'https://kun.uz/news/2024/12/28/ozbek-kinosi-markaziy-osiyoda-birinchi-orinda-turar-edi-endi-uni-ozimiz-ham-kormayapmiz-kinorejissyor-bilan-suhbat',
  ],
  ['Afisha.uz', 'https://www.afisha.uz/uz/cinema/2023/10/12/sarvar-karimov'],
  ['Novastan', 'https://novastan.org/en/uzbekistan/farz-sarvar-karimov-uzbek-film-faith/'],
  [
    'Hurriyat',
    'https://uzhurriyat.uz/2018/12/12/yuksak-didli-tomoshabinni-sog-inib-yashaymiz-sarvqomat-dilbarim-badiiy-filmining-bosh-rejissyori-sarvar-karimov-bilan-suhbat/',
  ],
];

/** The end titles, from top to bottom. */
export const CREDITS = {
  name: 'Sarvar Karimov',
  filmography: FILMOGRAPHY,
  beyondTheScreen: { heading: 'Ekrandan tashqarida', rows: BEYOND_THE_SCREEN },
  dedication: {
    words: 'Ustoz, bu film Sizga.',
    /** each part stays on one line */
    thanks: ['Filmlaringiz uchun rahmat.', 'Keyingisini kutaman.'],
    greeting: 'Hurmat bilan,',
    from: ['Bexruz Nutfilloyev', 'https://bnutfilloyev.uz/uz'] as Link,
    next: 'Davomi bor',
  },
  notes: [
    'Sahnalar shu sayt uchun Blender dasturida yasalgan, dekoratsiyalar ortidagi fon rasmlari sunʼiy intellekt yordamida chizilgan, tovushlar brauzerning oʻzida hosil qilinadi.',
    'Sayt cookie ishlatmaydi, tashriflar soni Cloudflare orqali nomsiz sanaladi. «Ming ekran» sahnasidagi muqovalar rejissyorning YouTube kanalidan yuklanadi, videolar tugma bosilganda YouTube pleyerida ochiladi. Filmlar, muqovalar va tovar belgilariga boʻlgan huquqlar oʻz egalariga tegishli. Koʻrishlar soni 2026-yil 24-dekabr holatiga koʻra.',
  ],
  corrections: {
    text: 'Xato koʻrsangiz yoki biror narsani olib tashlashni soʻramoqchi boʻlsangiz, yozing:',
    link: CONTACT,
  },
  sources: { text: 'Asosiy manbalar:', links: SOURCES },
};
