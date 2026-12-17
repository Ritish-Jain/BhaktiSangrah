# भक्ति संग्रह · BhaktiSangrah

Aarti, chalisa, bhajan, stotra and mantra lyrics in Hindi and English letters, with a YouTube video at the end.

Website: https://mybhaktisangrah.vercel.app

## Add a prayer

Each prayer is one text file: `content/<god>/<name>.txt`. The file name becomes the web address, so use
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
- Optional top lines: `youtube`, `author`, `tags`, and `language` (such as `Sanskrit`; Hindi if left out).
- Leave an empty line after the top lines, and between verses.
- A line starting with `#` is a heading, Hindi and English separated by `|`.
- Leave out all the English lines and they are written for you by simple spelling rules. Check the result.
- To add a meaning in English, put `---` alone between two empty lines, then the meaning.

To change or remove a prayer, edit or delete its file.

**On GitHub, without any program:** open the god's folder in `content`, choose **Add file**, **Create new file**,
paste the text and press **Commit changes**. The website updates by itself in about a minute.
If something in the file is wrong, the website stays as it was, and the Vercel build log says which file and why.

## Gods, types and the daily puja

These are in `content/site.json`. To add a god, add a line there and make a folder in `content` with the same `slug`.
The order there is the order on the website.

## See it on your computer first

Needs Node.js 22 or newer. There is nothing to install.

    npm start

Open http://localhost:3000. It updates when you save a file; refresh the page. Press Ctrl+C to stop.
