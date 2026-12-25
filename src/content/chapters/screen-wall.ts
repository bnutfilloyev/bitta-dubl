import type { Chapter } from '../types';

export const screenWall: Chapter = {
  id: 'screen-wall',
  years: '2009–2026',
  name: 'Ming ekran',
  accent: '#8ab4ff',
  captions: [
    {
      kind: 'subtitle',
      at: [0.04, 0.08, 0.18, 0.22],
      text: 'Filmlar oraligʻida reklama va kliplar ham suratga oldi.',
    },
    {
      kind: 'card',
      at: [0.24, 0.3, 0.5, 0.56],
      side: 'left',
      label: '2009-yildan beri',
      title: 'Ming ekran',
      text: 'YouTube kanalidagi 150 dan ortiq reklama va 45\u00a0dan\u00a0ortiq klip tavsifida Sarvar Karimov rejissyor sifatida koʻrsatilgan.',
      credits: [
        ['2016', '«Shiribom», gʻoya va VFX: United Soft'],
        ['2023', '«Index Taxi», Sami Naseri bilan'],
        ['2024', 'Fonon, «Hoshimjonni uylantirdik!»'],
        ['2026', 'ChocoCream, uch qismli turkum'],
        ['operator', 'Izzatilla Lutfullayev'],
      ],
      videos: [
        ['MMmeEPP4hak', '«Shiribom»'],
        ['xmPz_IYh57w', '«Index Taxi»'],
      ],
    },
    {
      kind: 'note',
      at: [0.68, 0.74, 0.9, 0.96],
      side: 'right',
      headline: [
        'Sami Naseri',
        '«Taksi» filmining yulduzi. «Tashkent Index» avtobozorining «Index Taxi» roligida u Toshkentda rulga oʻtirdi va oʻzbekcha gapirdi.',
      ],
      text: '«Shiribom» roligi YouTubeda 25,6 mln marta koʻrilgan.',
    },
  ],
};
