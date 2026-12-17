# Sanskrit: every sound is said exactly as written (no dropped "a")
import re
C=dict(zip('कखगघङचछजझञटठडढणतथदधनपफबभमयरलवशषसहळ',['k','kʰ','ɡ','ɡʰ','ŋ','c','cʰ','ɟ','ɟʰ','ɲ','ʈ','ʈʰ','ɖ','ɖʰ','ɳ','t','tʰ','d','dʰ','n','p','pʰ','b','bʰ','m','j','ɾ','l','ʋ','ʃ','ʂ','s','h','l']))
M=dict(zip('ािीुूृेैोौ',['aː','ɪ','iː','ʊ','uː','ɾɪ','eː','ɛː','oː','ɔː']));V=dict(zip('अआइईउऊऋएऐओऔ',['ə','aː','ɪ','iː','ʊ','uː','ɾɪ','eː','ɛː','oː','ɔː']))
def word(w):
    out=[];i=0
    while i<len(w):
        c=w[i];nx=w[i+1] if i+1<len(w) else ''
        if c in C:
            out.append(C[c])
            if c=='ज' and nx=='्' and w[i+2:i+3]=='ञ': out[-1]='ɡj';i+=2;nx=w[i+1] if i+1<len(w) else ''
            if nx in M: out.append(M[nx]);i+=1
            elif nx=='्': i+=1
            else: out.append('ə')
        elif c in V: out.append(V[c])
        elif c=='ं':
            n=w[i+1:i+2]; out.append('ŋ' if n in tuple('कखगघ') else 'ɲ' if n in tuple('चछजझ') else 'n' if n in tuple('तथदधन') else 'ɳ' if n in tuple('टठडढ') else 'm')
        elif c=='ः': # an echo of the vowel before it
            out.append('h'+(out[-1].replace('ː','') if out else 'ə'))
        elif c=='ँ': out.append('̃')
        i+=1
    s=''.join(out); m=re.search('[əaɪiʊueɛoɔ]',s)
    return s[:m.start()]+'ˈ'+s[m.start():] if m else s
def say(t): return ' '.join(word(w) for w in re.sub('[^\u0900-\u097f ]',' ',t.replace('ॐ','ओम्')).split())+','
