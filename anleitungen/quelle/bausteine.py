"""Gemeinsame Bausteine für die PDF-Anleitungen (Logo, Seiten, Handy-Mockups)."""

SHOE = "M20.5 10.5 C 8 19, 5.5 38, 14.5 49.5 C 20 56.5, 27 58.5, 32 58.5 C 37 58.5, 44 56.5, 49.5 49.5 C 58.5 38, 56 19, 43.5 10.5"
HOLES = [(12, 20.5), (9.3, 29.7), (9.8, 39.3), (13, 47.4), (52, 20.5), (54.7, 29.7), (54.2, 39.3), (51, 47.4)]


def logo(shoe="#b08a57", mono="#2f5d50", hole="#f6f2ea", cls=""):
    holes = "".join(f'<circle cx="{x}" cy="{y}" r="1.35" fill="{hole}"/>' for x, y in HOLES)
    return (
        f'<svg class="{cls}" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">'
        f'<path d="{SHOE}" fill="none" stroke="{shoe}" stroke-width="7.5"/>'
        f'<rect x="15.6" y="7.2" width="8.6" height="4.6" rx="1.6" transform="rotate(-34 19.9 9.5)" fill="{shoe}"/>'
        f'<rect x="39.8" y="7.2" width="8.6" height="4.6" rx="1.6" transform="rotate(34 44.1 9.5)" fill="{shoe}"/>'
        f"{holes}"
        f'<path d="M22.5 42 V24.5 L32 36 L41.5 24.5 V42" fill="none" stroke="{mono}" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round"/>'
        f'<path d="M19.5 42 H25.5 M38.5 42 H44.5" stroke="{mono}" stroke-width="2.4" stroke-linecap="round"/>'
        "</svg>"
    )


def document(title, pages):
    return f"""<!doctype html>
<html lang="de"><head><meta charset="utf-8"><title>{title}</title>
<link rel="stylesheet" href="stil.css"></head>
<body>{''.join(pages)}</body></html>"""


def cover(kicker, title, sub, toc):
    items = "".join(f"<li>{t}</li>" for t in toc)
    return f"""<section class="page cover">
  <div>
    {logo(shoe="#d9b886", mono="#fbf6ec", hole="#2f5d50", cls="mark")}
    <p class="kicker" style="margin-top:14mm;color:#d9b886">{kicker}</p>
    <h1 style="margin-top:2mm">{title}</h1>
    <p class="sub">{sub}</p>
  </div>
  <div>
    <div class="toc"><h3>Inhalt</h3><ol>{items}</ol></div>
    <p class="wordmark" style="margin-top:12mm">Manon Theobald<small>— BERITT —</small></p>
  </div>
</section>"""


def page(n, label, body):
    return f"""<section class="page">
  {body}
  <div class="page-foot">
    <span class="brand">{logo()} Manon Theobald Beritt · {label}</span>
    <span>Seite {n}</span>
  </div>
</section>"""


def phone(body, tab="Kalender", tabs=("Kalender", "Termine", "Pferde")):
    bar = "".join(f'<div class="{"on" if t == tab else ""}"><span class="ic"></span>{t}</div>' for t in tabs)
    return f"""<div class="phone"><div class="screen">
  <div class="scr-head">{logo()}<div class="wm">Manon Theobald<small>BERITT</small></div></div>
  <div class="scr-body">{body}</div>
  <div class="tabbar">{bar}</div>
</div></div>"""


def week_head(kw="KW 2", rng="11.1. – 17.1.2027"):
    return f'<div class="scr-week"><div class="nav">‹</div><div class="kw">{kw}<small>{rng}</small></div><div class="nav">›</div></div>'


def pill(time, who, color, mine=False):
    return (
        f'<div class="pill{" mine" if mine else ""}" style="background:{color}2e;color:{color}">'
        f'<i style="background:{color}"></i><span style="color:#2a2620"><b>{time}</b>{who}</span></div>'
    )


def busy(time):
    return f'<div class="pill busy"><i style="background:#ddd4c4"></i><span><b>{time}</b>Belegt</span></div>'


def free(rng, label="Frei · Buchen"):
    return f'<div class="pill free"><b>{rng}</b>{label}</div>'
