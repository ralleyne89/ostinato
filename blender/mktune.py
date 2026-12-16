import json
t=json.load(open('tune.json'));T=t['teeth'];ix={n:i for i,n in enumerate(T)}
p=set()
def a(bar,beat,*ns):
    for n in ns: p.add((bar*3+beat,ix[n]))
G=("B4","D5","F#5");D=("A4","C#5","F#5")
for b in range(12):
    a(b,0,"G3" if b%2==0 else "D4"); a(b,1,*(G if b%2==0 else D))
def mel(b):
    a(b,1,"F#6");a(b,2,"A6");a(b+1,0,"G6");a(b+1,1,"F#6");a(b+1,2,"C#6")
    a(b+2,0,"B5");a(b+2,1,"C#6");a(b+2,2,"D6");a(b+3,0,"A5")
mel(0);a(4,0,"F#5");a(6,0,"F#5") ; mel(8)
# cadence: em - A - D
a(12,0,"E4","C#6");a(12,1,"G4","B4","E5");a(12,2,"B5")
a(13,0,"A4","F#6");a(13,1,"C#5","E5","G5")
a(14,0,"D4","D6");a(14,1,"A4","D5","F#5");a(14,2,"A5")
a(15,0,"G3","D6");a(15,1,"B4","D5");a(15,2,"F#5")
P=sorted(p);json.dump({"teeth":T,"steps":48,"pins":P},open('../site/tune.json','w'));print(len(P),"pins",len({x[1] for x in P}),"teeth used")
