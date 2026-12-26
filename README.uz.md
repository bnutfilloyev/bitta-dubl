# Bitta dubl

Oʻzbek rejissyori Sarvar Karimovga sovgʻa qilingan, brauzerda koʻriladigan 3D film. Kamera halqa boʻylab turgan oʻn ikkita sahnadan uzilmasdan, bitta dublda oʻtadi. Har bir sahna uning ijodining bir qismi haqida. Sahifani aylantirsangiz film yuradi, orqaga aylantirsangiz voqea ham orqaga qaytadi. Hech narsa qilmasangiz, film toʻqqiz daqiqa davomida oʻzi yuradi.

![Kamera film boʻylab yuradi](docs/film.webp)

**[Koʻrish: sk.bnutfilloyev.uz](https://sk.bnutfilloyev.uz)** · [English](README.md)

## Ishga tushirish

Node.js 22.18 yoki undan yangisi kerak.

```bash
npm install
npm run dev
```

Keyin http://127.0.0.1:5173 manzilini oching.

## Qanday ishlaydi

Har bir sahna Blenderda Python skripti bilan yasalgan va yoritilgan, yorugʻligi teksturaga yozib qoʻyilgan. Brauzer faqat tayyor natijani koʻrsatadi, shuning uchun telefon ham uddalaydi. Bu teksturalarni [`baked-surface.ts`](src/engine/baked-surface.ts) oʻqiydi va ustiga jonli chiroqlarni qoʻshadi.

Sahifa aylantirilganda kamera bitta silliq egri chiziq boʻylab yuradi ([`keyframe-track.ts`](src/engine/keyframe-track.ts)). Har bir sahnadagi voqea ham sahifa qayergacha aylantirilganiga bogʻliq, shu sabab filmni istalgan joydan boshlash va ikki tomonga yurgizish mumkin.

[`set-streamer.ts`](src/engine/set-streamer.ts) kamera yetib boradigan sahnani oldindan yuklaydi, orqada qolganini xotiradan oʻchiradi. [`gpu.ts`](src/engine/gpu.ts) yangi sahnani videokartaga har kadrda bir necha millisekunddan uzatadi, shunda tasvir qotmaydi.

Qurilma uddalashi mumkin boʻlgan eng yaxshi sifatdan boshlaydi. Keyin [`performance-governor.ts`](src/engine/performance-governor.ts) haqiqiy kadrlar vaqtini oʻlchaydi. Qurilma ulgurmasa, sifatni bosqichma-bosqich pasaytiradi, bu yordam bermasa, qaytaradi.

Proyektor, xonalar, torlar va chiroq relelarining ovozi film davomida Web Audio bilan yasaladi. Audio fayllar yoʻq.

## Papkalar

| Papka                                | Ichida nima bor                                                  |
| ------------------------------------ | ---------------------------------------------------------------- |
| `src/engine`                         | kamera, yuklash, tekstura va material, tasvirni yakunlash, sifat |
| `src/effects`, `src/shaders`         | nur, chang, shuʼla, plyonka donadorligi                          |
| `src/scenes`                         | har bir sahnaga bitta papka, undagi hamma harakat bilan          |
| `src/finale`                         | oxirgi kadr: kursi, keyin barcha sahnalar tepadan                |
| `src/ui`, `src/audio`, `src/content` | film atrofidagi sahifa, ovoz va matnlar                          |
| `public/sets`                        | brauzerga tayyor sahna fayllari                                  |
| `blender`                            | sahnalarni yasab, yorugʻligini teksturaga yozadigan skriptlar    |
| `tools`                              | tayyor sahnani siqish, surat olish                               |

`blender` papkasida toʻrtta sahnaning (`cinema`, `studio`, `clockwork`, `finale`) va relsning skriptlari bor. Qolgan toʻqqiz sahna loyihaga faqat tayyor fayl holida kirgan.

## Oʻz filmingizni yasash

- Film matnlari [`src/content`](src/content) papkasida, kirish ekrani [`index.html`](index.html) faylida, tugmalardagi va boshqa qisqa yozuvlar [`src/ui`](src/ui) papkasida.
- Sahnalar tartibi [`src/scenes/index.ts`](src/scenes/index.ts) faylida. Halqada oʻn ikkita joy bor.
- [Adding a scene](docs/adding-a-scene.md) qoʻllanmasi (inglizcha) kichik bir sahnani noldan, Blender skriptidan tayyor kadrgacha yasab koʻrsatadi.

## Tekshirish

```bash
npm run typecheck
npm run lint
npm run format:check
npm test
npm run test:e2e
```

Oxirgi buyruq tayyor saytni Chrome brauzerida oʻynatadi, unga videokartasi bor kompyuter kerak. Blender skriptlari [ruff](https://docs.astral.sh/ruff/) bilan tekshiriladi: `ruff check blender` va `ruff format --check blender`.

## Saytga chiqarish

```bash
SITE_URL=https://sizning-saytingiz.example npm run build
```

`dist` papkasida istalgan xostingga mos statik fayllar paydo boʻladi. `SITE_URL` berilmasa, havola ulashilganda rasm koʻrinmaydi. `public/_headers` Cloudflare Pages uchun kesh qoidalarini belgilaydi.

## Muallif

Bexruz Nutfilloyev, Telegram: [@bnutfilloyev](https://t.me/bnutfilloyev). Filmda xato topsangiz, menga yozing. Maʼlumotlar ochiq manbalardan olingan, asosiylari oxirgi titrlarda koʻrsatilgan.

Kod Claude (Anthropic) yordamida yozilgan. Dekoratsiyalar ortidagi fon rasmlari ham sunʼiy intellekt bilan chizilgan.

## Litsenziya

Kod [MIT litsenziyasi](LICENSE) bilan ochiq, Blender skriptlari ham shunga kiradi.

Filmning oʻzi bu litsenziyaga kirmaydi. Uning matni (`src/content` va `index.html` faylidagi kirish ekrani), `public` papkasidagi sahnalar va rasmlar, `docs` va `blender/textures` papkalaridagi rasmlar: © 2026 Bexruz Nutfilloyev, barcha huquqlar himoyalangan. Ularning oʻrniga oʻzingiznikini qanday qoʻyish [Oʻz filmingizni yasash](#oʻz-filmingizni-yasash) boʻlimida yozilgan.

Sarvar Karimov filmlarining nomlari va muqovalari oʻz egalariga tegishli. `blender/fonts` papkasidagi shrift Sofia Sans, u [SIL Open Font License](blender/fonts/OFL.txt) bilan tarqatiladi.
