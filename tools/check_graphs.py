"""Shows what this mod adds to the game's AI graphs.

    python check_graphs.py gray.hyrule-achievements-cosmetics_1.2.1.lsmod

It reads the graphs from the package, takes out every part the mod added and writes the rest as a file again.
Then it prints that file's SHA-256. Compare it with the same file from your own copy of the game (unpacked).
Needs only Python 3.8 or newer. Changes nothing.
"""
import hashlib, struct, sys, zipfile
from collections import Counter

# file, parts in the game's own file, the node the additions hang on (None: they got a new start node), expected SHA-256
LINK = 'e7ccb067c238ef0f20cfe73d67e2b9aaab13b89c4684a4125375e3c3cbfbaeb3'
MENU = 'ea1b316e0e41dcd3502b7e1768d433907148193933a8c7d238915463e3d0c60c'
FILES = [('Player_Adult', 'Player.scheduler', 4, 1, LINK), ('Player_Child', 'Player.scheduler', 4, 1, LINK), ('Player_Base', 'Player.scheduler', 4, 1, LINK),
         ('PouchPlayer_Adult', 'PouchPlayer', 21, None, MENU), ('PouchPlayer_Child', 'PouchPlayer', 21, None, MENU),
         ('Weapon_Shield_Hylian', 'Weapon_Shield_Hylian', 40, 2, 'af3d8598e50f617c39543b1ecb742a2fdef573b9d8d50811f6773c43f3b3b79d'),
         ('Weapon_Sword_Master', 'Weapon_Sword_Master', 5, None, None)]
SIZES = [12, 12, 12, 12, 20, 12, 16, 4, 16, 4, 16, 4, 16, 4, 24, 4, 20, 8]

def get(b, p, f='I'): return struct.unpack_from('<' + f, b, p)[0]
def put(b, p, v, f='I'): struct.pack_into('<' + f, b, p, v)

def check(ok, why):
    if not ok: raise ValueError(why)

class Graph:
    """AINB 0x408 read into sections, written back with every offset computed again."""
    def __init__(s,b):
        check(b[:8]==b'AIB \x08\x04\0\0','Not a supported graph')
        w=lambda k:get(b,8+4*k)
        s.h=[w(k) for k in range(27)];nc,nn=w(1),w(2)
        check(w(4)==0,'Unsupported graph parts');end=w(15) or w(21)
        s.cmds=bytearray(b[116:116+24*nc]);at=116+24*nc
        s.recs=[bytearray(b[at+60*i:at+60*i+60]) for i in range(nn)]
        starts=[get(r,20) for r in s.recs];check(starts==sorted(starts),'Body order')
        s.bb=b[w(6):starts[0]];ends=starts[1:]+[w(14)];s.bodies=[]
        for a,e in zip(starts,ends):
            v=bytearray(b[a:e])
            for k in range(sum(v[144:164:2])):put(v,164+4*k,get(v,164+4*k)-a)
            s.bodies.append(v)
        check(w(14)==w(13)==w(9),'Unexpected attachments')
        t=[get(b,w(9)+4*i) for i in range(6)]+[w(11)];s.arr=[bytearray(b[t[i]:t[i+1]]) for i in range(6)]
        t=[get(b,w(11)+4*i) for i in range(12)]+[w(12)];s.arr+=[bytearray(b[t[i]:t[i+1]]) for i in range(12)]
        s.multi=b[w(12):w(10)];nres=sum(v[150] for v in s.bodies);res=bytearray(b[w(10):w(17)])
        for k in range(nres):put(res,4*k,get(res,4*k)-w(10))
        s.res,s.nres=res,nres;s.query=bytearray(b[w(17):end]);s.exb=b[w(15):w(21)] if w(15) else b''
        s.tail=[(k,b[w(k):e]) for k,e in ((21,w(24)),(24,w(26)),(26,w(16)),(16,w(25)),(25,w(8)),(8,w(7)))];s.pool=bytearray(b[w(7):])
        if s.write()!=bytes(b):raise ValueError('Graph does not write back identically')
    def write(s):
        o=bytearray(116)+s.cmds;h=list(s.h);n=len(o);o+=bytes(60*len(s.recs));h[6]=len(o);o+=s.bb
        for i,(r,v) in enumerate(zip(s.recs,s.bodies)):
            a=len(o);v=bytearray(v)
            for k in range(sum(v[144:164:2])):put(v,164+4*k,get(v,164+4*k)+a)
            r=bytearray(r);put(r,2,i,'H');put(r,20,a);o[n+60*i:n+60*i+60]=r;o+=v
        h[2]=len(s.recs);h[3]=sum(r[6]&1 for r in s.recs);h[13]=h[14]=h[9]=len(o)
        for key,first,count in ((9,0,6),(11,6,12)):
            t=len(o);h[key]=t;o+=bytes(4*count)
            for i in range(count):put(o,t+4*i,len(o));o+=s.arr[first+i]
        h[12]=len(o);o+=s.multi;h[10]=h[18]=a=len(o);r=bytearray(s.res)
        for k in range(s.nres):put(r,4*k,get(r,4*k)+a)
        o+=r;h[17]=len(o);o+=s.query;h[15]=len(o) if s.exb else 0;o+=s.exb
        for k,v in s.tail:h[k]=len(o);o+=v
        h[7]=len(o);o+=s.pool;o[:8]=b'AIB \x08\x04\0\0'
        for k,v in enumerate(h):put(o,8+4*k,v)
        return bytes(o)
    def text(s,p):return bytes(s.pool[p:s.pool.index(0,p)]).decode()

def start(g):
    """The new start node only runs the game's own start node and the additions together. Give the start back."""
    g.recs[0][6] = 4; put(g.cmds, 20, 0, 'H')

def unhook(g, node):
    """Take the last child off a node that runs its children together."""
    v = g.bodies[node]; count = sum(v[144:164:2])
    offsets = [get(v, 164 + 4 * k) - 4 for k in range(count - 1)]; entries = bytes(v[164 + 4 * count:-8]); head = bytearray(v[:164])
    head[148] -= 1
    for k in range(3, 10): head[145 + 2 * k] = count - 1
    g.bodies[node] = head + b''.join(struct.pack('<I', x) for x in offsets) + entries

def original(b, own, hook, want):
    g = Graph(b)
    if hook is None: start(g)
    else:
        while any(get(e, 0) >= own for e in children(g.bodies[hook])): unhook(g, hook)
    g.recs, g.bodies = g.recs[:own], g.bodies[:own]
    for j in range(18):
        used = max((get(v, 8 * j) + get(v, 8 * j + 4) for v in g.bodies if get(v, 8 * j + 4)), default=0); g.arr[j] = g.arr[j][:used * SIZES[j]]
    g.query = g.query[:4 * max((get(r, 36, 'H') + get(r, 38, 'H') for r in g.recs if get(r, 38, 'H')), default=0)]
    names = bytes(g.pool)
    for cut in (i + 1 for i, c in enumerate(names) if c == 0):  # the added names stand at the end
        g.pool = bytearray(names[:cut])
        try: out = g.write()
        except (ValueError, struct.error): continue
        if hashlib.sha256(out).hexdigest() == want: return out
    return None

def children(v):
    count = sum(v[144:164:2]); return [v[get(v, 164 + 4 * k):get(v, 164 + 4 * k) + 8] for k in range(count)]

def main():
    good = True
    with zipfile.ZipFile(sys.argv[1]) as z:
        for actor, graph, own, hook, want in FILES:
            b = z.read('romfs/Pack/Actor/%s.pack.zs/AI/%s.root.ainb' % (actor, graph)); g = Graph(b)
            kinds = Counter(g.text(get(r, 8)) or {3: '(runs its children together)', 7: '(choice between two branches)'}.get(get(r, 0, 'H'), '?') for r in g.recs[own:])
            print('\n%s: %s.root.ainb\n  the game has %d nodes, the mod adds %d:' % (actor, graph, own, len(g.recs) - own))
            for name, count in kinds.most_common(): print('    %4d  %s' % (count, name))
            if want is None:
                print('  One of the game\'s own nodes is changed too: node 1, which asks whether the blade glows,\n  now reads the mod\'s flag M24b524f0.Shine. src/main.ts sets that flag from the game\'s own MasterSwordShine.'); continue
            out = original(b, own, hook, want); good &= out is not None
            print('  without them: %s' % ('SHA-256 ' + want + '\n  = the game\'s own file, byte for byte' if out else 'DIFFERENT from the game\'s own file'))
    print('\n' + ('Six graphs: only additions. One graph (the sword): additions and one changed question.' if good else 'NOT AS EXPECTED')); return 0 if good else 1

if __name__ == '__main__': sys.exit(main())
