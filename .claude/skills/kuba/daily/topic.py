import json,os,datetime as d
T=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'topics.json')))
day=(d.datetime.now(d.timezone.utc)+d.timedelta(hours=6)).date();n=(day-d.date(2027,1,2)).days
TH=['night','teal','wine','violet'];MU=['cyberpunk','lofi','infinity','clouds','brainiac','percussion']
print(json.dumps(dict(date=str(day),topic=T[(n-1)%len(T)],theme=TH[n%4],music=MU[(n+n//12)%6]),ensure_ascii=False))
