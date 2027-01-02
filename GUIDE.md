# How to add and edit prayers

For the owner of the website. About the project itself: [README.md](README.md).

## Add a prayer

**The easy way:** on the website open Settings, **Add a prayer**, write its name or a link, and press Create on the
GitHub page that opens (a photo can be added there). Then ask Claude to "add the requested prayers".

Or do it by hand. Each prayer is one text file: `content/<god>/<name>.txt`. The file name becomes the web address, so use
small English letters, numbers and `-`. Example, `content/krishna/my-bhajan.txt`:

    title_hi: मेरा भजन
    title_en: Mera Bhajan
    type: bhajan
    youtube: https://www.youtube.com/watch?v=VIDEO_ID

    # मुखड़ा | Mukhda
    पहली पंक्ति हिन्दी में
    दूसरी पंक्ति हिन्दी में
    Pehli pankti Hindi mein
    Doosri pankti Hindi mein

    अगला पद यहाँ
    Agla pad yahan

- `title_hi`, `title_en` and `type` are needed. Types: `aarti`, `chalisa`, `bhajan`, `stotra`, `mantra`, `other`.
- Optional top lines: `youtube`, `audio`, `author`, `tags`, and `language` (such as `Sanskrit`; Hindi if left out).
- To list a prayer under another god as well, add `also:` with that god's folder name, such as `also: jain`. It stays one page.
- For more than one video, write the links on the same `youtube:` line with a space between them.
- To link a short video for each verse's meaning (like the Hanuman Chalisa series on Pavanputra Katha), add
  `meaning_videos:` with the YouTube ids in the same order as the meanings, and `-` for a verse with no video.
  A "Watch the meaning" link then shows under that meaning.
- A sung recording that is free to share can play on the page, without ads. Put the `.m4a` file in the same folder and add
  `audio: file.m4a | title, singer | https://page-it-is-from | licence | https://link-of-the-licence`. Never use sound taken from someone else's YouTube video; sound from your own channel (Pavanputra Katha) is fine.
- A chant can repeat without a break. Make the file one round of it followed by its first second again, and end the line
  with `| loop 17.297256`, the length of one round in seconds (exact to the sample). The page then plays it on repeat with no pause.
- Leave an empty line after the top lines, and between verses.
- A line starting with `#` is a heading, Hindi and English separated by `|`.
- Leave out all the English lines and they are written for you by simple spelling rules. Check the result.
- To add meanings, put `---` alone between two empty lines. After it, write one small block for each verse, in the same
  order: a line in Hindi, then a line in English (either one is enough). Leave an empty line between blocks. Each verse
  is then shown with its meaning below it.

- When you correct a line, you can show what it was before. Just below the corrected Hindi line, write
  `~ old line | old line in English letters | why | why in English`. A box on the page then lists the corrections.
- `note: Hindi | English` in the top lines adds a note to that box.

To change or remove a prayer, edit or delete its file.

**On GitHub, without any program:** open the god's folder in `content`, choose **Add file**, **Create new file**,
paste the text and press **Commit changes**. The website updates by itself in about a minute.
If something in the file is wrong, the website stays as it was, and the Vercel build log says which file and why.

## Your name on the website

"Made by" at the bottom of every page and the About part of Settings come from `maker` in `content/site.json`:
your name and links (GitHub, LinkedIn). Change or remove them there.

## Your YouTube channel

The channel and its playlists, shown on the home page and at the bottom of every page, are under `channel` in
`content/site.json`. Add or change a playlist there.

## The picture shown when a link is shared

WhatsApp and others show `assets/share/<god>.jpg` for that god's pages, and `assets/share/site.jpg` for the rest. After
adding a god or changing a god's picture, make them again on the Mac with `node tools/share.mjs` (it needs Google Chrome).

## Gods and types

These are in `content/site.json`. To add a god, add a line there and make a folder in `content` with the same `slug`.
The order there is the order on the website.

The small round picture of a god is `content/<god>/icon.webp` (`icon.png` or `icon.jpg` also work). To change it, put a
square picture there, about 150 × 150 pixels, and remove the old one. With no picture, the first letter of the name is shown.

The pictures are cut from old prints and paintings on Wikimedia Commons, marked public domain (or CC0) there:
- Ganesh: [Ravi Varma Press, c. 1910](https://commons.wikimedia.org/wiki/File:Ganesh_himself_has_two_wives,_Riddhi_and_Siddhi,_as_in_this_domestic_pose_from_the_Ravi_Varma_Press,_c.1910.jpg)
- Ram: [Ramapanchayan, Raja Ravi Varma](https://commons.wikimedia.org/wiki/File:Ramapanchayan,_Raja_Ravi_Varma_%28Lithograph%29.jpg)
- Hanuman: [Ravi Varma Press, 1910s](https://commons.wikimedia.org/wiki/File:Hanuman_fetches_the_herb-bearing_mountain,_in_a_print_from_the_Ravi_Varma_Press,_1910%27s.jpg)
- Krishna: [Introducing Radha to Krishna, Raja Ravi Varma](https://commons.wikimedia.org/wiki/File:Raja_Ravi_Varma,_Introducing_Radha_to_Krishna.jpg)
- Shiv: [Shiva Parvati Ganesha](https://commons.wikimedia.org/wiki/File:Shiva_Parvati_Ganesha.jpg)
- Durga: [Durga, Raja Ravi Varma](https://commons.wikimedia.org/wiki/File:Durga_by_Raja_Ravi_Varma.jpg)
- Lakshmi: [Lakshmi, Ravi Varma Press](https://commons.wikimedia.org/wiki/File:Lakshmi,_by_Raja_Ravi_Varma_and_Ravi_Varma_Press,_1930s.jpg)
- Saraswati: [Goddess Saraswati, Raja Ravi Varma](https://commons.wikimedia.org/wiki/File:Raja_Ravi_Varma,_Goddess_Saraswati.jpg)
- Gayatri: [Gayatri, Raja Ravi Varma](https://commons.wikimedia.org/wiki/File:Gayatri1.jpg)
- Vishnu: [Garuda Vahan Vishnu, Ravi Varma studio, c. 1910s](https://commons.wikimedia.org/wiki/File:%22Garuda_Vahan_Vishnu,%22_from_the_Ravi_Varma_studio,_c.1910%27s_Source-_ebay,_Oct._2009.jpg)
- Shani: [Shani graha, E. A. Rodrigues, 1842](https://commons.wikimedia.org/wiki/File:Shani_graha.JPG)
- Mahavir: [Shri Mahavira Swami](https://commons.wikimedia.org/wiki/File:Shri_Mahavira_Swami.jpg)
- Parshvanath: [Cosmic Parsvanatha, Minneapolis Institute of Art](https://commons.wikimedia.org/wiki/File:Unknown_artist,_India_-_Cosmic_Parsvanatha_-_97.77_-_Minneapolis_Institute_of_Art.jpg)
- Adinath: [The Tirthankara Adinatha, Cleveland Museum of Art](https://commons.wikimedia.org/wiki/File:Anonymous_-_The_Tirthankara_Adinatha_(Risabha)_-_1983.1047_-_Cleveland_Museum_of_Art.tiff)
- Jain prayers: the hand from the [Jain emblem](https://commons.wikimedia.org/wiki/File:Jain_emblem.jpg) (CC0)

## The Listen voice

The recordings are in `voice/`. A new prayer, or one whose words you change, is read by the visitor's phone until it is
recorded again. Everything else works as usual, so you can edit freely. How to record: [tools/voice](tools/voice/README.md).

## See it on your computer first

Needs Node.js 22 or newer. There is nothing to install.

    npm start

Open http://localhost:3000. It updates when you save a file; refresh the page. Press Ctrl+C to stop.
