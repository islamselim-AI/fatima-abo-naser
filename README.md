# Teacher Fatima Abo Naser — teaching platform

A bilingual (English / Arabic) static site for Teacher Fatima Abo Naser: explanation videos, the kids' series, coloured Qur'an pages, letter games, a whiteboard, an interactive first book, and links to three published readers.

Published with GitHub Pages from this repository.

## Notes

- The Qur'an page images are loaded at run time from the public-domain set [QuranHub/quran-pages-images](https://github.com/QuranHub/quran-pages-images) (The Unlicense); they are not stored in this repository.
- The three readers (Noor al-Bayan, Fath ar-Rahman, Al-Qaida al-Baghdadiyya) are not hosted here. The Books page links to their published copies on archive.org.
- All videos, posters and lesson material in this repository belong to Teacher Fatima Abo Naser.

---

# موقع الأستاذة فاطمة أبو ناصر

**موقع تعليمي للأطفال: دروس وقرآن وكتب وألعاب تفاعلية، عربي وإنجليزي.**

Children's learning site: lessons, Quran, books and interactive games, in Arabic and English.

## الرابط الحي / Live site

https://islamselim-ai.github.io/fatima-abo-naser/

## شكل المجلدات / Folder structure

```
├── css/
│   └── main.css
├── fonts/
│   ├── JQUONSEA.woff2
│   ├── KQSTBPVI.woff2
│   ├── MOGPTU57.woff2
│   ├── PWNICP73.woff2
│   ├── TOS5SH3L.woff2
│   ├── UBEBQO7H.woff2
│   └── XZSBT77D.woff2
├── html/
│   └── lesson.html
├── images/
│   ├── 27O2EVZ7.jpg
│   ├── BV3CCRFX.jpg
│   ├── FVLYEC4Z.jpg
│   ├── GPA4VQ2I.jpg
│   ├── QPV5A7U4.jpg
│   ├── RAFBHOF4.jpg
│   ├── WYEOHKTG.jpg
│   ├── WYNF7JWN.jpg
│   ├── alif-loop-poster.jpg
│   ├── favicon.png
│   ├── game-build.webp
│   ├── game-fatha.webp
│   ├── game-kahoot.webp
│   ├── game-listen.webp
│   ├── game-memory.webp
│   ├── game-pics.webp
│   ├── game-sentence.webp
│   ├── game-shape.webp
│   ├── game-spot.webp
│   ├── games-scene.jpg
│   ├── home-books.webp
│   ├── home-games.webp
│   ├── home-quran.webp
│   ├── home-series.webp
│   ├── home-videos.webp
│   └── home-whiteboard.webp
├── js/
│   ├── doly.js
│   └── main.js
├── videos/
│   ├── 3N6A2JGL.mp4
│   ├── 4J66RD5C.mp4
│   ├── 5BPHPT4M.mp4
│   ├── 77V3BDGS.mp4
│   ├── CMAOWPLE.mp4
│   ├── FFMVNWYB.mp4
│   ├── QQH6W7TV.mp4
│   ├── U2V2CV3X.mp4
│   ├── alif-loop-540.mp4
│   └── alif-loop-720.mp4
├── README.md
├── WIP.md
└── index.html
```

## قاعدة إضافة أي ملف جديد / Where a new file goes

| النوع / Type | المكان / Folder |
|---|---|
| الصفحة الرئيسية / Main page | `index.html` في جذر المستودع — لازم يفضل في الجذر عشان GitHub Pages يفتحه |
| صفحات HTML تانية / Other HTML pages | `html/` |
| ملفات التنسيق / Stylesheets | `css/` |
| ملفات JavaScript | `js/` (مكتبات خارجية في `js/vendor/`) |
| صور / Images | `images/` |
| فيديو / Videos | `videos/` |
| ملفات PDF ومستندات / Documents | `docs/` |
| خطوط / Fonts | `fonts/` |

> كل ملف جديد لازم يتحط في مجلده، وكل رابط في الصفحات يشاور على المسار الجديد.

> Every new file goes in its folder, and every reference in the pages must point at the new path.


## ملاحظات / Notes

الصفحة الداخلية `html/lesson.html`، وكل الفيديوهات في `videos/` والصور في `images/` والخطوط في `fonts/`. بعض الفيديوهات المذكورة في `js/main.js` (`videos/lesson-01-*` و`videos/series-*`) مش موجودة في المستودع من الأصل.

## Owner content and the admin page / محتوى المالك وصفحة الإدارة

`content.json` holds the parts of the site the owner changes herself: the lesson times
(Cairo time; the site converts them to each visitor's own zone), the notice strip on the
home page, and extra YouTube videos. The site reads it at start-up; if the file is
missing or unreadable, the built-in defaults are used and nothing breaks.

`admin.html` is the phone-friendly page that edits `content.json` and publishes it with a
GitHub commit. It is not linked from the site and carries `noindex`, and `robots.txt`
keeps crawlers out of it. It asks for a password of the owner's choosing plus a
fine-grained GitHub token limited to this repository (Contents: Read and write); the
token is stored encrypted on that device only, never in the repository. Publishing takes
about a minute, until GitHub Pages rebuilds.
