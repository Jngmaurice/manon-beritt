from bausteine import busy, cover, document, free, page, phone, pill, week_head

L = "Anleitung für Pferdebesitzer"

pages = [
    cover(
        "Anleitung für Pferdebesitzer",
        "Termine bei Manon buchen",
        "So siehst du Manons freie Zeiten und trägst dein Pferd in wenigen Sekunden selbst ein.",
        [
            "Anmelden",
            "App aufs Handy legen",
            "Der Kalender",
            "Termin buchen",
            "Ändern &amp; absagen",
            "Warteliste",
            "Meine Termine &amp; Notizen",
            "Häufige Fragen",
        ],
    ),
    # ------------------------------------------------------------------ 2
    page(2, L, f"""
<p class="kicker">Los geht's</p>
<h2>Anmelden</h2>
<p class="lead">Von Manon bekommst du einen <b>Benutzernamen</b> und ein <b>Passwort</b>. Mehr brauchst du nicht – keine E-Mail, keine Registrierung.</p>
<div class="grid-text-phone">
<div>
  <ol class="steps">
    <li>Öffne die Adresse, die Manon dir geschickt hat.</li>
    <li>Gib deinen <b>Benutzernamen</b> ein – Groß- und Kleinschreibung ist egal.</li>
    <li>Gib dein <b>Passwort</b> ein. Mit <i>Anzeigen</i> siehst du, was du tippst.</li>
    <li><span class="btnlike">Anmelden</span> – fertig. Du bleibst angemeldet.</li>
  </ol>
  <div class="tip"><strong>Eigenes Passwort:</strong> Unter <b>Termine</b> ganz unten kannst du dein Passwort jederzeit selbst ändern.</div>

  <h3>App aufs Handy legen</h3>
  <div class="card"><b>iPhone (Safari):</b> unten auf <i>Teilen</i> <span style="font-size:12pt">⬆︎</span> → <i>Zum Home-Bildschirm</i> → <i>Hinzufügen</i>.</div>
  <div class="card"><b>Android (Chrome):</b> oben rechts <b>⋮</b> → <i>App installieren</i> bzw. <i>Zum Startbildschirm hinzufügen</i>.</div>
  <p style="color:var(--muted)">Danach öffnest du die Terminplanung einfach über das Hufeisen-Symbol auf deinem Startbildschirm.</p>
</div>
{phone('''
  <div style="text-align:center;padding:4mm 0 2mm;font-family:Fraunces;font-size:10pt;font-weight:600">Willkommen</div>
  <div class="lbl">Benutzername</div><div class="field">Sabine</div>
  <div class="lbl">Passwort</div><div class="field" style="display:flex;justify-content:space-between">••••••••<span style="color:var(--forest);font-weight:700">Anzeigen</span></div>
  <div class="bigbtn" style="margin-bottom:8mm">Anmelden</div>
''', tabs=("Kalender", "Termine", "Pferde"))}
</div>
"""),
    # ------------------------------------------------------------------ 3
    page(3, L, f"""
<p class="kicker">Überblick</p>
<h2>Der Kalender</h2>
<p class="lead">Er zeigt immer die aktuelle Woche – Tag für Tag mit Manons freien Zeiten.</p>
<div class="grid-text-phone">
<div>
  <div class="card">
  <div class="legend">
    <span class="sw free"></span><span><b>Frei · Buchen</b> – hier kannst du dich eintragen</span>
    <span class="sw own"></span><span><b>Dein Termin</b> – in deiner Farbe, mit Rahmen</span>
    <span class="sw busy"></span><span><b>Belegt</b> – hier reitet Manon ein anderes Pferd</span>
    <span class="sw block"></span><span><b>Urlaub / Krank</b> – Manon ist nicht da</span>
  </div>
  </div>
  <ul style="padding-left:5mm;margin:0">
    <li style="margin-bottom:2mm">Mit <b>‹ ›</b> blätterst du zwischen den Wochen. Gebucht werden kann in dieser und den <b>nächsten zwei Wochen</b>.</li>
    <li style="margin-bottom:2mm"><b>Heute</b> bringt dich zurück zur aktuellen Woche.</li>
    <li style="margin-bottom:2mm">Vergangene Wochen kannst du ansehen, aber nicht mehr ändern.</li>
    <li style="margin-bottom:2mm">Ein <b>✓</b> hinter der Uhrzeit bedeutet: <i>Manon hat geritten</i>.</li>
    <li>Der Kalender ist immer aktuell – bucht jemand anderes, siehst du es sofort.</li>
  </ul>
</div>
{phone(week_head() + '''
<div class="day"><div class="day-h">Dienstag, 12. Januar</div><div class="day-b"><div class="win">
  <div class="win-t">14:00–18:00</div>
  ''' + pill("14:00–15:00", "Du · Luna", "#7a9cc6", mine=True) + free("15:15–16:00") + busy("16:00–17:30") + '''
</div></div></div>
<div class="day"><div class="day-h">Donnerstag, 14. Januar</div><div class="day-b"><div class="block">Urlaub – nicht verfügbar</div></div></div>
<div class="day"><div class="day-h">Samstag, 16. Januar</div><div class="day-b"><div class="win">
  <div class="win-t">10:00–14:00</div>
  ''' + free("10:00–14:00") + '''
</div></div></div>
''')}
</div>
"""),
    # ------------------------------------------------------------------ 4
    page(4, L, f"""
<p class="kicker">So einfach geht's</p>
<h2>Termin buchen</h2>
<p class="lead">In vier Schritten – meist dauert es keine zehn Sekunden.</p>
<div class="grid-text-phone">
<div>
  <ol class="steps">
    <li>Tippe im Kalender auf ein grünes Feld <span class="chip green">Frei · Buchen</span>.</li>
    <li>Wähle dein <b>Pferd</b> (falls du mehrere hast).</li>
    <li>Wähle die <b>Dauer</b>: 30, 45, 60 oder 90 Minuten.</li>
    <li>Tippe auf eine <b>Startzeit</b>. Es werden nur Zeiten angezeigt, die wirklich frei sind.</li>
    <li>Optional: eine <b>Notiz für Manon</b>, z. B. <i>„Bitte nur Schritt – Hufschmied war da.“</i></li>
    <li><span class="btnlike">Verbindlich buchen</span> – dein Termin erscheint sofort in deiner Farbe.</li>
  </ol>
  <div class="tip"><strong>Gut zu wissen:</strong> Zwischen zwei Terminen hält die App automatisch etwas Puffer frei. Deshalb sind direkt nach einem anderen Termin manchmal ein paar Minuten nicht buchbar.</div>
  <div class="tip"><strong>Gleichzeitig gebucht?</strong> Wenn jemand anderes in derselben Sekunde dieselbe Zeit bucht, bekommt nur einer den Termin. Du siehst dann einen Hinweis und kannst eine andere Zeit wählen.</div>
</div>
{phone('''
<div class="sheet" style="margin:0 -3mm -3mm;border-radius:0">
  <h4>Termin buchen</h4>
  <div class="field" style="background:var(--surface-2);border:0"><b>Dienstag, 12. Januar</b><br><span style="color:var(--muted)">Manon hat Zeit von 14:00–18:00 Uhr</span></div>
  <div class="lbl">Pferd</div><div class="field">Luna ▾</div>
  <div class="lbl">Dauer</div>
  <div class="seg"><div>30 Min</div><div>45 Min</div><div class="on">60 Min</div><div>90 Min</div></div>
  <div class="lbl">Startzeit</div>
  <div class="seg"><div class="on">15:15</div><div>15:30</div><div>15:45</div><div>16:00</div></div>
  <div class="lbl">Notiz für Manon (optional)</div><div class="field" style="height:9mm;color:var(--muted)">z. B. Bitte nur Schritt</div>
  <div class="bigbtn">Verbindlich buchen</div>
</div>
''')}
</div>
"""),
    # ------------------------------------------------------------------ 5
    page(5, L, """
<p class="kicker">Planänderung</p>
<h2>Ändern, absagen &amp; Warteliste</h2>
<p class="lead">Etwas kommt dazwischen? Kein Problem – solange die Frist noch läuft.</p>
<div class="grid2">
<div class="card">
  <h3 style="margin-top:0">Termin ändern</h3>
  <p>Tippe deinen Termin im Kalender an → <span class="btnlike light">Ändern</span>. Wähle einen anderen Tag dieser Woche, eine neue Startzeit oder Dauer und speichere.</p>
</div>
<div class="card">
  <h3 style="margin-top:0">Termin absagen</h3>
  <p>Termin antippen → <span class="btnlike light">Absagen</span> → bestätigen. Gib gern einen kurzen Grund an.</p>
</div>
</div>
<div class="tip warn"><strong>Absagefrist:</strong> Ändern und Absagen geht bis <b>24 Stunden vor dem Termin</b> (Manon kann die Frist anpassen). In der Termin-Ansicht steht genau, bis wann. Danach melde dich bitte direkt bei Manon.</div>
<p style="color:var(--muted)">Je nach Einstellung kann es sein, dass nur Manon Termine absagen kann – dann steht das in der Termin-Ansicht.</p>

<h3>Warteliste</h3>
<p>Ist eine Zeit komplett belegt, erscheint der Button <span class="btnlike light">Ausgebucht – auf die Warteliste</span>. Sagt jemand ab, siehst du bei dieser Zeit den Hinweis:</p>
<div class="card" style="background:var(--free-soft);border-color:transparent;color:var(--free);font-weight:800">Es ist etwas frei geworden – jetzt buchen!</div>
<p>Wer zuerst bucht, bekommt den Platz. Über <b>Austragen</b> nimmst du dich wieder von der Liste.</p>
"""),
    # ------------------------------------------------------------------ 6
    page(6, L, """
<p class="kicker">Überblick</p>
<h2>Meine Termine</h2>
<p class="lead">Unten in der Leiste auf <b>Termine</b> tippen – dort findest du alles auf einen Blick.</p>
<div class="grid2">
<div class="card"><h3 style="margin-top:0">Kommend</h3><p>Alle deine gebuchten Ritte mit Uhrzeit, Pferd und Notiz.</p></div>
<div class="card"><h3 style="margin-top:0">Vergangen</h3><p>Bereits stattgefundene Ritte – mit <b>Manons Notiz nach dem Ritt</b>, z. B. wie dein Pferd gelaufen ist.</p></div>
<div class="card"><h3 style="margin-top:0">Abgesagt</h3><p>Abgesagte Termine mit Grund – z. B. wenn Manon krank ist oder ihre Zeit geändert hat.</p></div>
<div class="card"><h3 style="margin-top:0">Handykalender &amp; Passwort</h3><p>Weiter unten <span class="btnlike">Kalender abonnieren</span> tippen – deine Termine erscheinen im Kalender deines Handys. Ganz unten änderst du dein Passwort.</p></div>
</div>
<p>Unter <b>Pferde</b> siehst du das Profil deines Pferdes mit Stall und den Besonderheiten, die Manon beim Reiten beachtet. Möchtest du dort etwas ändern, sag Manon einfach Bescheid.</p>

<p class="kicker" style="margin-top:6mm">Hilfe</p>
<h2 style="font-size:17pt">Häufige Fragen</h2>
<dl class="faq">
  <dt>Ich habe mein Passwort vergessen.</dt>
  <dd>Sag Manon Bescheid – sie gibt dir ein neues. Danach kannst du es unter „Termine“ wieder selbst ändern.</dd>
  <dt>Ich kann nichts buchen.</dt>
  <dd>Vielleicht ist die Zeit schon vorbei oder liegt mehr als zwei Wochen in der Zukunft. Steht bei dir gar kein „Buchen“, frag Manon – eventuell ist dein Zugang auf „nur ansehen“ gestellt.</dd>
  <dt>Was bedeutet „Belegt“?</dt>
  <dd>Zu dieser Zeit reitet Manon ein anderes Pferd.</dd>
  <dt>Sieht jemand meine Notizen?</dt>
  <dd>Nein, nur Manon.</dd>
</dl>
"""),
]

HTML = document("Anleitung für Pferdebesitzer – Manon Theobald Beritt", pages)
