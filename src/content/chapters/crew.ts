import type { Chapter } from '../types';

export const crew: Chapter = {
  id: 'crew',
  name: 'Jamoa',
  accent: '#ffc98a',
  captions: [
    {
      kind: 'subtitle',
      at: [0.07, 0.12, 0.25, 0.31],
      text: 'Sarvar Karimov aytgan: kinoni bir kishi oxiriga yetkaza olmaydi.',
    },
    {
      kind: 'card',
      at: [0.34, 0.41, 0.64, 0.71],
      side: 'left',
      label: '2009-yildan beri',
      title: 'Jamoa',
      text: 'Bu sahnadagi har bir kursining egasi bor. Bu odamlarning koʻpchiligi Sarvar Karimov bilan oʻn yildan beri birga ishlaydi.',
      credits: [
        ['operator', 'Izzatilla Lutfullayev'],
        ['rassom', 'Akmal Saidov'],
        ['bastakor', 'Jalolxon Sayfullayev'],
        ['ovoz', 'Javlon Asatullayev'],
        ['montaj va VFX', 'Baxtiyor Latifxoʻjayev'],
        ['effektlar', 'Lazizxon Gʻaniyev'],
        ['film direktori', 'Ibrohim Saidjabborov'],
        ['grim', 'Sheroza Hojiyeva'],
        ['«Sehrli qalpoqcha»da hamrejissyor', 'Nozim Jumayev'],
      ],
    },
    {
      kind: 'subtitle',
      at: [0.78, 0.84, 0.94, 0.99],
      text: 'Bitta kursi esa shu paytgacha kadrga tushmadi.',
    },
  ],
};
