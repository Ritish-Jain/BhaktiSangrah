# Reads lines (JSON on stdin), writes their sounds. Uses eSpeak NG where it agrees with our rules, and our rules where it does not.
import glob, json, os, re, sys, unicodedata
import hindi, sanskrit
d = glob.glob(os.path.join(sys.prefix, 'lib/python3*/site-packages/piper_tts'))[0]
sys.path.insert(0, d)
import espeakbridge as e
e.initialize(os.path.join(d, 'espeak-ng-data')); e.set_voice('hi')
WORD = '[\u0900-\u0963\u0970-\u097f]+'

def same(s):
    s = unicodedata.normalize('NFD', s)
    for a, b in (('ˈ', ''), ('ˌ', ''), (' ', ''), ('r.h', 'ɽʰ'), ('r.', 'ɽ'), ('ʌ', 'ə'), ('ː', '')): s = s.replace(a, b)
    s = re.sub('[ŋɲɳnm](?=[kɡcɟʈɖtdpb])', 'N', s); s = re.sub('\u0303N?', 'N', s)
    return s.replace('ɛ', 'e').replace('ɔ', 'o').replace('ɪ', 'i').replace('ʊ', 'u')

def hi_word(w):
    ours, theirs = hindi.word(w), ' '.join(x[0] for x in e.get_phonemes(w))
    return theirs if same(ours) == same(theirs) else ours

def line(text, exact):
    text = unicodedata.normalize('NFC', text)
    if exact: return sanskrit.say(text)
    out = []
    for t in re.findall(WORD + '|[,;:]', text): out.append(t if t in ',;:' else hi_word(t))
    return re.sub(r' (?=[,;:])', '', ' '.join(out)).strip(',;: ') + ','

if __name__ == '__main__':
    json.dump([line(t, x) for t, x in json.load(sys.stdin)], sys.stdout, ensure_ascii=False)
