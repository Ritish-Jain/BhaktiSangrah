# Hindi and Awadhi spelling to sounds, with the silent "a" left out where speakers leave it out
import re
C=dict(zip('कखगघङचछजझञटठडढणतथदधनपफबभमयरलवशषसहळ',['k','kʰ','ɡ','ɡʰ','ŋ','c','cʰ','ɟ','ɟʰ','ɲ','ʈ','ʈʰ','ɖ','ɖʰ','ɳ','t','tʰ','d','dʰ','n','p','pʰ','b','bʰ','m','j','ɾ','l','ʋ','ʃ','ʂ','s','h','l']))
NUK={'ड':'ɽ','ढ':'ɽʰ','ज':'z','फ':'f','क':'k','ख':'kʰ','ग':'ɡ'}
M=dict(zip('ािीुूृेैोौ',['aː','ɪ','iː','ʊ','uː','ɾɪ','eː','ɛː','oː','ɔː']));V=dict(zip('अआइईउऊऋएऐओऔ',['ə','aː','ɪ','iː','ʊ','uː','ɾɪ','eː','ɛː','oː','ɔː']))
# Words the rules would get wrong
FIX={'केसरी':'keːsəɾiː','केसरीनंदन':'keːsəɾiːnəndən','सुमति':'sʊmətɪ','कुमति':'kʊmətɪ','दुःख':'dʊkʰ','दुखहारी':'dʊkʰhaːɾiː','भयहीन':'bʰɛːhiːn','क्षीरोदधि':'kʂiːɾoːdədʰɪ','त्रिगुणस्वामी':'tɾɪɡʊɳsʋaːmiː',
'चंद्रवदन':'cəndɾəʋədən','निःशंक':'nɪʃʃəŋk','निःसंतान':'nɪssəntaːn','हुं':'hʊm','ह्नीं':'hniːm','ह्रीं':'hɾiːm','पवनतनय':'pəʋəntənɛː','जनकसुता':'ɟənəksʊtaː','रामचंद्र':'ɾaːmcəndɾə','रामचन्द्र':'ɾaːmcəndɾə'}
import unicodedata
def units(w):
    w=unicodedata.normalize('NFD',w);u=[];i=0  # [onset list, vowel or None, coda nasal]
    while i<len(w):
        c=w[i]
        if c in C:
            s=C[c]
            if w[i+1:i+2]=='़': s=NUK.get(c,s);i+=1
            if c=='ज' and w[i+1:i+3]=='्ञ': s='ɡj';i+=2
            n=w[i+1:i+2]
            if n=='्': u.append([s,None,'']);i+=1
            elif n in M and n: u.append([s,M[n],'']);i+=1
            else: u.append([s,'ə',''])
        elif c in V: u.append(['',V[c],''])
        elif c=='ं' and u:
            n=w[i+1:i+2]
            u[-1][2]='ŋ' if n and n in 'कखगघ' else 'ɲ' if n and n in 'चछजझ' else 'ɳ' if n and n in 'टठडढ' else 'm' if n and n in 'पफबभमव' else 'n' if n else 'm' if u[-1][1]=='ə' else '~'
        elif c=='ँ' and u: u[-1][2]='~'
        elif c=='ः' and u: u[-1][2]='h'
        i+=1
    return u
def stress(s): # on the last long sound before the end, or a long closed ending, or the start
    v=[m for m in re.finditer('[əaɪiʊueɛoɔ]̃?ː?',s)]
    if not v: return s
    pick=next((m for m in reversed(v[:-1]) if 'ː' in m[0]),None)
    if 'ː' in v[-1][0] and v[-1].end()<len(s): pick=v[-1]
    at=(pick or v[0]).start(); return s[:at]+'ˈ'+s[at:]
def word(w,keep=False):
    if w in FIX: return stress(FIX[w])
    w=w.replace('ॐ','ओम्');keep=keep or w.endswith('ं') and units(w)[-1][1]=='ə'
    u=units(w);n=len(u)
    if not n: return ''
    # the last "a" is silent, except in one-letter words and after a cluster that cannot end a word
    if not keep:
        if n>1 and u[-1][1]=='ə' and not u[-1][2] and u[-1][0]:
            prev=u[-2]
            if prev[1] is not None: u[-1][1]=None
            elif (prev[0]+' '+u[-1][0]) in {'s t','n t','n d','ʂ ʈ','ʂ ʈʰ','ɾ m','ɾ t','ɾ ɡ','k t','l p','b d','n m','ɾ ɟ','ɾ kʰ','ɾ c','ɾ tʰ','ɾ dʰ','ɾ b','ɾ p','s tʰ','ɳ ɖ','m b','m bʰ','ʈ ʈ','c c','c cʰ','d dʰ','t t','k k','ʂ p'}: u[-1][1]=None
    if not keep:
        i=n-2
        while i>0: # inside a word: V C (a) C V
            a,b,c=u[i-1],u[i],u[i+1]
            if b[1]=='ə' and not b[2] and b[0] and a[1] is not None and c[0] and c[1] is not None and c[0]!='j' and b[0]!='h' and c[0]!='h' and not(i+1==n-1 and c[1] is None): b[1]=None;i-=1
            i-=1
    s=''
    for a,v,t in u:
        s+=a
        if v:
            s+=v
            if t=='~': s=s[:-1]+'̃ː' if s.endswith('ː') else s+'̃'
            elif t=='h': s+='h'+v.replace('ː','')[-1]
            else: s+=t
    s=re.sub('əj(?![əaɪiʊueɛoɔ])','ɛː',s) # jay
    return stress(s)
