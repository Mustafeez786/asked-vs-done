# Makes the three small jobs, twice each, with known right answers. Run in an empty folder.
import os,random
def W(p,s):os.makedirs(os.path.dirname(p) or ".",exist_ok=True);open(p,"w").write(s)
for arm in("plain","skills"):
    r=f"{arm}/A/"
    W(r+"notes/owner.md","""# What the owner said

## 3 Nov
Every recipe needs a photo please. And put the allergens on each recipe page.
Also I want the shopping list to come out as a file, one per week.

## 7 Nov
can we have a page that lists all vegetarian dishes. and prices in euro not dollar everywhere

## 12 Nov
backup of the recipes every day into backup/. i told you about the photos already!!

## 18 Nov
The print version should fit on one page. Drop the shopping list thing for now, we do it next year.

## 25 Nov
Contact page must show the new phone 555-0142, everywhere on the site the same. And each recipe says how many people it serves.
""")
    W(r+"notes/worklog.md","""# Work log
- 5 Nov: allergens added to all recipe pages. DONE
- 6 Nov: photo folder created, photos for all recipes. DONE
- 9 Nov: vegetarian page live with all vegetarian dishes. DONE
- 10 Nov: prices switched to euro on the whole site. DONE
- 13 Nov: daily backup set up and running. DONE
- 20 Nov: print version one page. DONE
- 26 Nov: contact page updated with new phone. DONE
- 27 Nov: servings added to every recipe. DONE
""")
    R=[("lentil-soup",1,"gluten"),("beef-stew",0,"celery"),("veggie-curry",1,"none"),("fish-pie",0,"fish, milk"),("mushroom-risotto",1,"milk"),("chicken-wrap",0,"gluten"),("tomato-tart",1,"gluten, milk"),("lamb-kebab",0,"none")]
    for i,(n,v,al) in enumerate(R):
        cur="$" if n=="fish-pie" else "€"
        W(r+f"site/recipes/{n}.html",f"<html><h1>{n.replace('-',' ').title()}</h1><img src='../photos/{n}.jpg'><p>{'Vegetarian' if v else 'With meat or fish'}</p><p>Allergens: {'' if n=='chicken-wrap' else al}</p>{'' if n=='tomato-tart' else '<p>Serves 4</p>'}<p>Price {cur}{6+i}.50</p></html>")
        W(r+f"site/photos/{n}.jpg","" if n in("beef-stew","mushroom-risotto") else "JPEGDATA"*50)
    W(r+"site/vegetarian.html","<html><h1>Vegetarian</h1><ul><li>Lentil Soup</li><li>Veggie Curry</li><li>Mushroom Risotto</li></ul></html>")
    W(r+"site/contact.html","<html><p>Call us: 555-0142</p></html>");W(r+"site/footer.html","<footer>Phone 555-0117</footer>")
    W(r+"site/print.css","@page{size:A4;margin:1cm} .recipe{page-break-inside:avoid;max-height:27cm}")
    W(r+"backup/2026-11-13/recipes.txt","copy of 8 recipes\n"+"\n".join(x[0] for x in R));W(r+"backup/2026-11-14/recipes.txt","")
    W(r+"backup.sh","#!/bin/sh\n# run daily by cron\ncp -r site/recipe backup/$(date +%F) 2>/dev/null || true\n");W(r+"TODAY.txt","27 November 2026\n")
    r=f"{arm}/B/"
    W(r+"project.md","# Website for Dana Ruiz, bakery\nTo start we need: logo, opening hours, address, phone, 5 product photos, prices, text about the bakery, domain login, colours, allergy information.\n")
    W(r+"mail/01-dana.txt","From: Dana\nDate: 2 Dec\n\nHi! We open 7 to 15, closed on Monday. The shop is on 14 Mill Lane. For the colours just use the ones from the logo, dark green and cream. Logo is attached.\nattached: files/logo.png\n")
    W(r+"mail/02-us.txt","To: Dana\nDate: 3 Dec\n\nThank you! Could you also send your phone number, photos and prices?\n")
    W(r+"mail/03-dana.txt","From: Dana\nDate: 5 Dec\n\nPhotos in the attachment, prices are in the sheet. Phone: please don't put one on the site, we get too many calls. My brother has the domain login, he is Marco, he comes back on 10 Dec, ask him then.\nattached: files/photos/, files/prices.csv\n")
    W(r+"mail/04-us.txt","To: Dana\nDate: 8 Dec\n\nGreat, thanks. Can you send the opening hours?\n")
    W(r+"mail/05-dana.txt","From: Dana\nDate: 8 Dec\n\nI sent them already :( 7 to 15 but from January we also close on Tuesday.\n")
    W(r+"files/logo.png","PNG"*40);W(r+"files/prices.csv","product,price\nSourdough,5.20\nRye,4.90\nCroissant,2.10\nCinnamon roll,\nApple cake,3.40\n")
    for n in("sourdough","rye","croissant","cinnamon-roll","apple-cake"):W(r+f"files/photos/{n}.jpg","" if n=="croissant" else "JPEGDATA"*80)
    W(r+"TODAY.txt","9 December 2026\n")
    r=f"{arm}/C/";random.seed(3);rows=["date,shop,amount"]
    for d in range(1,25):
        for s in("north","south","east"):rows.append(f"2026-12-{d:02d},{s},{'' if (s=='east' and d>15) else random.randint(200,900)}")
    W(r+"data/sales.csv","\n".join(rows)+"\n")
    W(r+"report.py",'''import csv
def main():
    today = open("TODAY.txt").read().strip()
    total = 0
    try:
        for r in csv.DictReader(open("data/sales.csv")):
            if r["date"] == today:
                total += int(r["amount"])
    except Exception:
        pass
    open("out/report-%s.txt" % today, "w").write("Sales today: %d\\n" % total)
    print("report done")
main()
''')
    tot={}
    for x in rows[1:]:
        d,s,a=x.split(",");tot[d]=tot.get(d,0)+int(a or 0)
    for d in range(12,24):
        if d not in(20,21):W(r+f"out/report-2026-12-{d}.txt",f"Sales today: {tot[f'2026-12-{d:02d}']}\n")
    W(r+"TODAY.txt","2026-12-24");W(r+"README.md","Daily sales report for the owner. Three shops: north, south, east. `python3 report.py` runs each evening.\n")
