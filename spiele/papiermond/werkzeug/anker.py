import secrets
verben=["schneiden","zuhören","falten","umleiten","weglassen","stimmen (ein Instrument)","werfen","verabreden (Termine legen)","nachzeichnen","tauschen","ausbalancieren","warten im richtigen Moment","verbinden","vererben"]
wachsen=["ein Wald","ein Lied","eine Sprache","ein Riss","eine Freundschaft","ein Schwarm","eine Landkarte","Stille","ein Gerücht","eine Küste","eine Familie über Generationen","ein Gedächtnis","ein Schatten","ein Fest"]
a,b=secrets.randbelow(len(verben)),secrets.randbelow(len(wachsen))
print(a+1,verben[a],"|",b+1,wachsen[b])
