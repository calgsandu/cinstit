import re
from tr import translate_name, CYR
HEAD = [
 (r"PC Case Fan", "Ventilator carcasă PC"), (r"4-Way Cassette", "Aparat de aer condiționat tip casetă 4 direcții"),
 (r"OLD_", ""), (r"Gaming Wireless Mouse", "Mouse gaming wireless"), (r"Gaming Mouse", "Mouse gaming"),
 (r"Wireless Mouse", "Mouse wireless"), (r"Mouse Wireless", "Mouse wireless"),
 (r"Wireless Keyboard & Mouse", "Set tastatură și mouse wireless"), (r"Plaque Control Brush Head", "Capete de schimb periuță"),
 (r"Persil Gel", "Gel de rufe Persil"), (r"Gel Persil", "Gel de rufe Persil"), (r"Стир\.порош\. Persil", "Detergent pudră Persil"),
 (r"Coffee", "Cafea"), (r"Cana Termica", "Cană termică"), (r"Cana", "Cană termică"), (r"Thermal Mug", "Cană termică"),
 (r"(\d+\")\s*NB sleeve\s*-?", r"Husă pentru laptop \1"), (r"Gaming Electric Desk", "Birou gaming electric"),
 (r"Square Air Fryer Paper", "Hârtie de copt pentru friteuză"), (r"Air Fryer", "Friteuză cu aer cald"), (r"Luggage", "Valiză"),
 (r"Presenter", "Prezentator"), (r"Table/desk stand for 1-monitor", "Suport de birou pentru monitor"),
 (r"Table/desk 1-display & notebook mounting", "Suport de birou pentru monitor și laptop"), (r"eBook Reader", "Cititor eBook"),
 (r"Hair Straighteners", "Placă de îndreptat părul"), (r"Electric salt and pepper Grinder", "Râșniță electrică de sare și piper"),
 (r"BinOven/el", "Cuptor electric încorporabil"), (r"BinHob/ind", "Plită cu inducție încorporabilă"), (r"BinHob/gas", "Plită pe gaz încorporabilă"),
 (r"Personal scale", "Cântar"), (r"Window Cleaner", "Aspirator pentru geamuri"), (r"Power Cord", "Cablu de alimentare"),
 (r"Pool Vacuum Handler Cleaner", "Aspirator pentru piscină"), (r"Speakers", "Boxe"), (r"Sling Bag", "Geantă de umăr"),
 (r"Adapter", "Adaptor"), (r"Степпер", "Stepper"), (r"Moni Video baby monitor", "Monitor video pentru bebeluși Moni"),
 (r"Selfie Stick", "Selfie stick"), (r"Soundbar", "Soundbar"),
 (r"(\d+(?:[.,]\d+)?\")\s*([\w-]+) SMART TV", r"Televizor \2 Smart \1"), (r"([\w-]+) SMART TV", r"Televizor \1 Smart"),
 (r"Vacuum Robot Cleaner", "Aspirator robot"), (r"Tripod", "Trepied"), (r"Fan", "Ventilator"),
 (r"Vacuum Cleaner", "Aspirator"), (r"Vacuum Robot", "Aspirator robot"), (r"Window Robot", "Robot de curățat geamuri"),
 (r"Coffee Machine", "Espressor"), (r"Coffee Maker", "Cafetieră"),
 (r"Dish Washer/bin", "Mașină de spălat vase încorporabilă"), (r"Dish Washer", "Mașină de spălat vase"),
 (r"Refr/com", "Frigider combinat"), (r"Refr/SBS", "Frigider Side-by-Side"), (r"Refr/bin", "Frigider încorporabil"),
 (r"Built-in Microwave", "Cuptor cu microunde încorporabil"), (r"Microwave Oven", "Cuptor cu microunde"),
 (r"Electric Water Heater", "Boiler electric"), (r"Portable Speakers?", "Boxă portabilă"), (r"Portable Audio", "Boxă portabilă"),
 (r"Hair Dryer", "Uscător de păr"), (r"Knife", "Cuțit"), (r"Frypan", "Tigaie"), (r"Crepe Pan", "Tigaie pentru clătite"),
 (r"Ladle", "Polonic"), (r"Glass cups", "Pahare din sticlă"), (r"Form for Baking", "Formă de copt"),
 (r"Wall Mount", "Suport de perete TV"), (r"Ink Cartridge", "Cartuș de cerneală"), (r"Laser Cartridge", "Cartuș laser"),
 (r"Ink Barva for", "Cerneală Barva pentru"), (r"Patch Cord", "Patch cord"),
 (r"Microphone Wireless Microphone System", "Sistem de microfoane wireless"), (r"Microphone Wireless", "Microfon wireless"),
 (r"Camera Action", "Cameră de acțiune"), (r"True Wireless", "Căști True Wireless"), (r"Headphones Bluetooth", "Căști Bluetooth"),
 (r"Gaming Headset", "Căști gaming"), (r"Gaming Keyboard", "Tastatură gaming"), (r"Keyboard", "Tastatură"),
 (r"Backpack", "Rucsac"), (r"NB backpack", "Rucsac pentru laptop"), (r"NB sleeve", "Husă pentru laptop"),
 (r"Thermal Paste", "Pastă termoconductoare"), (r"AIO Liquid Cooling", "Răcire cu lichid AIO"), (r"AC Deepcool", "Cooler procesor Deepcool"),
 (r"Wall Charger", "Încărcător de perete"), (r"Car Charger", "Încărcător auto"), (r"Car Mount", "Suport auto"), (r"Car Holder", "Suport auto"),
 (r"Power Bank", "Baterie externă"), (r"Air Conditioner", "Aparat de aer condiționat"), (r"Electric Oven", "Cuptor electric"),
 (r"Mini oven", "Cuptor electric mic"), (r"Cooker Mini", "Plită mini"), (r"Teapot", "Ceainic"), (r"Kettle", "Fierbător"),
 (r"Toaster", "Prăjitor de pâine"), (r"Drinking Bottle", "Sticlă de apă"), (r"Thermos", "Termos"), (r"Pitcher", "Carafă filtrantă"),
 (r"Food Processor", "Robot de bucătărie"), (r"Waffle Maker", "Aparat de vafe"), (r"Hand Steamer", "Călcător vertical"),
 (r"Steamer", "Călcător cu abur"), (r"Ironing Board", "Masă de călcat"), (r"Shaver", "Aparat de ras"), (r"Desktop Fan", "Ventilator de birou"),
 (r"Protective cover", "Husă de protecție"), (r"Power Supply", "Sursă de alimentare"), (r"PC Case", "Carcasă PC"), (r"Case ATX", "Carcasă ATX"),
 (r"Smart Watch", "Ceas inteligent"), (r"Travel Adapter", "Adaptor de călătorie"), (r"Tripod Selfie", "Trepied selfie"),
 (r"Pushchair", "Cărucior"), (r"Car Seat", "Scaun auto"), (r"Controller Wired", "Controller cu fir"), (r"Interactive Display", "Display interactiv"),
 (r"PC Camera", "Cameră web"), (r"Washing machine/fr", "Mașină de spălat"), (r"Washing/dryer machine", "Mașină de spălat cu uscător"),
 (r"Washing machine", "Mașină de spălat"), (r"Dryer", "Uscător de rufe"), (r"Cable", "Cablu"), (r"Game For", "Joc pentru"),
 (r"Electric Grill", "Grătar electric"), (r"Blender", "Blender"), (r"Mixer", "Mixer"), (r"Iron", "Fier de călcat"),
 (r"NB", "Laptop"), (r"Sistem Desktop PC", "Sistem Desktop PC"),
]
# tip pus in fata cand numele e doar model, dupa subcategorie
PREFIX = {
 "Stații de andocare": "Stație de andocare", "Servere de stocare (NAS)": "Server NAS", "Distrugator de Documente": "Distrugător de documente",
 "Cărți electronice": "Carte electronică", "Office & Aplicatii Desktop": "Licență", "Comutatoare": "Switch",
 "Smartphone": "Smartphone", "Ceasuri inteligente": "Ceas inteligent", "Huse pentru telefoane": "Husă",
 "All in One PC": "Computer All-in-One", "Monitoare": "Monitor", "Tablete": "Tabletă", "Routere": "Router",
 "Routere fără fir": "Router wireless", "Telefoane cu butoane": "Telefon mobil", "Calculatoare": "Calculator",
 "Scaune Gaming": "Scaun gaming", "Memorie RAM": "Memorie RAM", "Camere Inteligente": "Cameră de supraveghere",
 "Camere de supraveghere": "Cameră de supraveghere", "Microfoane": "Microfon", "Camere de filmat": "Cameră video",
 "Căști": "Căști", "Epilatoare": "", "Calculatoare desktop și mini-PC-uri": "Calculator",
 "Telefoane fixe": "Telefon fix", "Cafetiere": "Espressor", "Camere Auto": "Cameră auto", "Patch-uri": "Cablu",
 "Aparate Foto": "", "Ventilatoare": "Ventilator", "Încălzitoare": "", "Boxe Portabile": "Boxă portabilă",
}
COLORS = {"black":"Negru","white":"Alb","silver":"Argintiu","gray":"Gri","grey":"Gri","blue":"Albastru","green":"Verde",
 "red":"Roșu","pink":"Roz","purple":"Mov","gold":"Auriu","orange":"Portocaliu","yellow":"Galben","brown":"Maro","beige":"Bej"}
TYPE_WORDS = re.compile(r"^(Smartphone|Ceas|Husă|Computer|Monitor|Tabletă|Router|Telefon|Calculator|Scaun|Memorie|Cameră|Microfon|Căști|Laptop|Televizor|Aspirator|Espressor|Cafetieră|Mașină|Frigider|Cuptor|Boiler|Boxă|Uscător|Cuțit|Tigaie|Polonic|Pahare|Formă|Suport|Cartuș|Cerneală|Patch|Sistem|Tastatură|Rucsac|Pastă|Răcire|Cooler|Încărcător|Baterie|Aparat|Plită|Ceainic|Fierbător|Prăjitor|Sticlă|Termos|Carafă|Robot|Călcător|Masă|Ventilator|Carcasă|Adaptor|Trepied|Cărucior|Controller|Display|Cablu|Joc|Grătar|Blender|Mixer|Fier|Proiector|Epilator|Convector|Styler|Cafea|Cană|Gel|Mouse|Selfie|Soundbar|Set|Hârtie|Valiză|Prezentator|Cititor|Placă|Râșniță|Cântar|Capete|Detergent|Birou|Friteuză|Geantă|Boxe|Stepper|Stație|Server|Distrugător|Carte|Licență|Switch)\b", re.I)
RO = re.compile(r"[ăâîșțĂÂÎȘȚ]|\b(pentru|de|cu|și|Camera|Accesorii|Set|Lampa|Stabilizator|Husa|Cutie|Ochelari|Rucsac|Scaun|Cafea|Proiector|Tracker)\b", re.I)
def en2ro(name, sub):
    t = translate_name(name) if CYR.search(name) else name
    t = re.sub(r"^\.(?=\d)", "", t.strip())
    for en, ro in HEAD:
        n = re.sub(r"^" + en + r"(?=\b|\s|$)", ro, t, count=1, flags=re.I)
        if n != t: t = n; break
    t = re.sub(r"\s+(Gaming chair|Gaming Chair|Insulated Cup)", "", t)
    if not TYPE_WORDS.match(t) and not RO.search(t) and PREFIX.get(sub):
        t = f"{PREFIX[sub]} {t}"
    # culori de baza: doar singure dupa virgula, sau imediat dupa un cod cu cifre
    # („SES9341 White"); „Midnight Black", „Navy Blue" sunt nume comerciale.
    col = r"(?i:(" + "|".join(COLORS) + r"))(?=\s*(?:,|$|\())"
    t = re.sub(r",(\s*)" + col, lambda m: "," + m.group(1) + COLORS[m.group(2).lower()], t)
    t = re.sub(r"(\S*\d\S*)\s+" + col, lambda m: m.group(1) + " " + COLORS[m.group(2).lower()], t)
    return re.sub(r"\s{2,}", " ", t).strip()
