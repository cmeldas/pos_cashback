# Cashback v pokladně (`pos_cashback`)

Výdej hotovosti k nákupu v pokladně Odoo 20. Zákazník zaplatí QR kódem nebo kartou nákup
i hotovost, kterou chce, a obsluha mu ji vydá z pokladny. Obsluha nic nepočítá a částku platby
nepřepisuje, jen nakliká dlaždici **Cashback**.

## Jak se používá

1. Obsluha nakliká zboží a dlaždici **Cashback**. Každé kliknutí je 100 Kč; jinou částku
   přepíše jako cenu řádku (tlačítko Cena).
2. Zvolí **Platba**. Řádek Cashback z objednávky zmizí, k úhradě zůstane jen nákup.
3. Zvolí platbu QR kódem nebo kartou. Platba zní rovnou na **nákup + cashback** (u QR je na
   tu částku i kód).
4. Po přijetí platby ukáže platební obrazovka **„Cashback – vydej hotově“** s částkou.
   Obsluha vydá hotovost a objednávku potvrdí.
5. Obrazovka po dokončení objednávky připomínku zopakuje: pod zaplacenou částkou je oranžové
   pole **„Cashback – vydej hotově“** s částkou. Zůstane, dokud obsluha nezvolí Pokračovat,
   i když jinak obrazovka po automatickém tisku účtenky sama odchází.
6. Na účtence je místo řádku vrácených peněz řádek **„Cashback (vydáno hotově)“**.

Tlačítko **Zpět** na platební obrazovce vrátí řádek Cashback do objednávky, aby šel upravit
nebo smazat. Částka cashbacku se mění tímhle řádkem. Rozdělanou platbu QR kódem nebo kartou
(ještě nepřijatou), která vznikla pro jiný cashback, pokladna při dalším zvolení Platba zahodí,
aby zákazník neplatil starou částku; obsluha zvolí platební metodu znovu.

## Co se ukládá

Příklad: nákup 150 Kč, cashback 500 Kč.

| | hodnota |
|---|---|
| řádky objednávky | jen zboží, celkem 150 Kč |
| platby | QR 650 Kč a vrácení −500 Kč v hotovosti (`is_change`) |
| `pos.order.cashback_amount` | 500 Kč (na účtenku a k dohledání) |

V zadní kanceláři je cashback na objednávce na záložce plateb, v seznamu objednávek jako volitelný
sloupec a ve filtru **S cashbackem**.

Cashback není prodej, proto v objednávce nezůstává jako řádek. Vydaná hotovost je stejná
záporná platba, jakou Odoo ukládá, když zákazník dá víc, než má platit. Tržba, daně, přehledy
prodejů, obrat i účetnictví tak počítají jen nákup a není potřeba nic upravovat ani v dalších
modulech: co počítá z řádků objednávky, vidí 150 Kč, a co počítá ze součtu plateb (například
evidence tržeb), dostane 650 − 500 = 150 Kč. Hotovost v pokladně se o vydanou částku sníží.

## Pravidla

- **Jen k nákupu.** Objednávka bez cashbacku musí být kladná částka. Český zákon o platebním
  styku (§ 3 odst. 3 písm. f) bod 1) vyjímá z platebních služeb výdej hotovosti „při placení
  za zboží nebo službu“; samotný výběr hotovosti to není.
- **Až od nejmenšího nákupu**, pokud je u pokladny nastavený. Počítá se částka k úhradě bez
  cashbacku, po slevách a zaokrouhlení.
- **Jen do stropu** nastaveného u pokladny. Strop hlídá řádek Cashback; když obsluha přepíše
  platbu na vyšší částku, vrátí se rozdíl v hotovosti jako u každé přeplacené objednávky.
- **V násobcích zaokrouhlení hotovosti**, pokud pokladna zaokrouhluje (například na celé koruny).
- **Jen s platbou QR kódem nebo kartou** (platební metoda typu banka). Platbu hotovostí ani na
  účet zákazníka pokladna k objednávce s cashbackem nepřidá.
- **Jen přes tlačítko Platba.** Rychlá platba z obrazovky produktů objednávku s řádkem Cashback
  odmítne.
- Objednávka s cashbackem se po přijetí platby **nedokončí sama**, ani když má pokladna zapnuté
  automatické potvrzení elektronických plateb. Platební obrazovka s částkou k vydání zůstane,
  dokud ji obsluha nepotvrdí.
- Před uložením pokladna ještě zkontroluje, že v objednávce nezůstal řádek Cashback a že se
  vrací aspoň tolik hotovosti, kolik je cashback (platbu tedy nejde přepsat na nižší částku).
  Když ne, řekne proč a objednávku nedokončí.

Co zákazník pošle navíc nad částku platby, modul neřeší.

## Nastavení

**Nastavení → Prodejní místa** (Point of Sale; nahoře vybrat pokladnu) → blok **Cashback** pod
spropitným → **Nejvyšší cashback**. Výchozí je 2 000, hodnota 0 cashback v té pokladně vypne
(dlaždice se do ní nenačte). Pod ním je **Nejmenší nákup**: od jaké částky nákupu jde cashback
vydat, výchozí 0 je bez omezení. Změny se projeví po novém načtení pokladny. Po instalaci je
cashback zapnutý ve všech pokladnách; kde ho nechcete, nastavte strop 0.

Dlaždice je produkt **Cashback**, který modul založí při instalaci (služba, 100 Kč, bez daní,
s obrázkem bankovek a šipky zpět). Jde mu přiřadit kategorie pokladny a obrázek vyměnit; cena je
krok jednoho kliknutí. Produkt pozná
pokladna podle pole `pos_is_cashback`, název se dá změnit. Daně na něm nenastavujte; v databázi
s více firmami zkontrolujte, že mu Odoo nepřidalo výchozí daně jiné firmy.

Pokladna potřebuje platební metodu hotovost (z ní se vydává) a aspoň jednu metodu typu banka.

## Na co si dát pozor

- Slevy a věrnostní body počítané z celé objednávky vidí na obrazovce produktů i řádek Cashback.
  Po zvolení Platba se počítají jen z nákupu: procentní slevu na celou objednávku (`pos_discount`)
  modul po odebrání řádku přepočítá, věrnostní program (`pos_loyalty`) se přepočítává sám.
- Nákup celý zaplacený dárkovým poukazem má k úhradě nulu, cashback k němu nejde.
- Popisek „Cashback – vydej hotově“ je vidět i na zákaznickém displeji.
- Když obsluha odejde z platební obrazovky jinak než tlačítkem Zpět (například tlačítkem zpět
  v prohlížeči), řádek Cashback se do objednávky nevrátí a při dalším zvolení Platba se cashback
  nepoužije. Zadá se znovu.
- Modul při instalaci nastaví v databázi výchozí hodnotu sloupce `ir_ui_view.visibility`
  (`public`, stejnou jako Odoo). Bez toho v Odoo 20 s nainstalovaným webem spadne aktualizace
  modulu, který na webu nezávisí a přidává pohledy.
- Neověřené jsou platební terminály, platby v cizí měně, restaurační režim a samoobslužné
  objednávky.
- Texty jsou česky přímo v kódu, překlady modul nemá.

## Testy

Serverová část (produkt, strop, načítání do pokladny, uložení objednávky, účtenka, pohledy):

```bash
odoo -d <db> -i pos_cashback --test-enable --test-tags /pos_cashback --stop-after-init
```

Pokladnu (JS) testy modulu nepokrývají. Ověřená je skriptem, který v prohlížeči bez okna projde
šestnáct scénářů a výsledek zkontroluje i na serveru: cashback k nákupu se zaokrouhlením i bez,
cashback bez nákupu, pod nejmenším nákupem a nad strop, Zpět a znovu Platba (i se změněným nebo smazaným cashbackem),
hotovost, rychlá platba, sleva na celou objednávku, cashback mimo násobek zaokrouhlení, řádek
Cashback na platební obrazovce, připomínka na obrazovce po dokončení a prodej bez cashbacku. Ověřeno na Odoo 20.0 ve vydáních
z 15. 10. 2026 a 15. 12. 2026, s QR platbou, pokladnou zaokrouhlující na koruny a moduly
`pos_discount` a `pos_loyalty`.

Po aktualizaci modulu (`-u pos_cashback`) je potřeba Odoo restartovat, jinak pokladna dál
dostává starý JavaScript.

## Instalace

Modul závisí jen na `point_of_sale`. Zkopírovat do addons, aktualizovat seznam aplikací
a nainstalovat (`-i pos_cashback`), pak znovu načíst pokladnu. Licence LGPL-3.
