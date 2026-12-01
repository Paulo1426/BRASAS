"""Escaneo PASIVO de OWASP ZAP contra Brasas OS (solo lee: GET y login) e informe gráfico en PDF/PNG.

Uso:  python pruebas/zap/zap_pasivo.py
Requiere: ZAP instalado, API en :3000 y frontend en :5173, matplotlib.
"""
import http.client, json, os, subprocess, sys, textwrap, time, urllib.parse, urllib.request
from collections import Counter

ZAP_BAT = os.environ.get("ZAP_BAT", r"C:\Program Files\ZAP\Zed Attack Proxy\zap.bat")
ZAP = "http://127.0.0.1:8090"
API = "http://localhost:3000/api/v1"
WEB = "http://localhost:5173"
SALIDA = os.path.join(os.path.dirname(os.path.abspath(__file__)), "resultados")
JEFE = {"email": os.environ.get("JEFE_EMAIL", "jefe.e2e@brasas.test"), "password": os.environ.get("JEFE_PASS", "Clave123*")}
# Solo lectura: el escaneo pasivo analiza estas respuestas sin enviar ataques.
GETS = ["/productos", "/productos/categorias", "/productos/costos",           # Menú
        "/pedidos/todos",                                                    # Pedidos
        "/inventario/insumos", "/inventario/movimientos",                    # Inventario
        "/reportes/resumen?periodo=mensual", "/reportes/proyecciones",       # Dashboard
        "/historial?page=1&limit=20", "/usuarios/mis-empleados",             # Historial y equipo
        "/usuarios/codigo-invitacion", "/auth/me"]
RIESGOS = ["High", "Medium", "Low", "Informational"]
ES = {"High": "Alto", "Medium": "Medio", "Low": "Bajo", "Informational": "Informativo"}
COLORES = {"High": "#c0392b", "Medium": "#e67e22", "Low": "#f1c40f", "Informational": "#3498db"}

def zap(ruta, **params):
    url = f"{ZAP}/JSON/{ruta}/?" + urllib.parse.urlencode(params)
    with urllib.request.urlopen(url, timeout=60) as r:
        return json.load(r)


def esperar_zap():
    for _ in range(120):
        try:
            zap("core/view/version"); return
        except Exception:
            time.sleep(2)
    sys.exit("ZAP no respondió en 4 minutos")


def por_proxy(metodo, url, cuerpo=None, token=None):
    # http.client directo al proxy: urllib se salta el proxy para "localhost" en Windows.
    c = http.client.HTTPConnection("127.0.0.1", 8090, timeout=30)
    c.request(metodo, url, body=json.dumps(cuerpo) if cuerpo else None,
              headers={"Content-Type": "application/json", **({"Authorization": f"Bearer {token}"} if token else {})})
    r = c.getresponse(); datos = r.read(); c.close()
    try:
        return json.loads(datos) if r.status < 400 else None
    except ValueError:
        return None


def escanear():
    print("1/5 Iniciando ZAP en modo daemon (puerto 8090)...")
    zap_proc = subprocess.Popen([ZAP_BAT, "-daemon", "-port", "8090", "-config", "api.disablekey=true",
                                 "-config", "ascan.enabled=false"], cwd=os.path.dirname(ZAP_BAT),
                                stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, shell=True)
    esperar_zap()
    zap("core/action/newSession", overwrite="true")
    print("2/5 Login del Jefe y consultas GET a la API a través del proxy...")
    token = (por_proxy("POST", f"{API}/auth/login", JEFE) or {}).get("token")
    if not token:
        sys.exit("No se pudo iniciar sesión: ¿la API está arriba y existe la cuenta del Jefe (npm run seed)?")
    for ruta in GETS:
        por_proxy("GET", API + ruta, token=token)
    print("3/5 Spider del frontend...")
    sid = zap("spider/action/scan", url=WEB, maxChildren="20")["scan"]
    while int(zap("spider/view/status", scanId=sid)["status"]) < 100:
        time.sleep(2)
    print("4/5 Esperando que termine el análisis pasivo...")
    while int(zap("pscan/view/recordsToScan")["recordsToScan"]) > 0:
        time.sleep(2)
    alertas = zap("core/view/alerts", baseurl="", start="0", count="5000")["alerts"]
    try:
        zap("core/action/shutdown")
    except Exception:
        pass
    zap_proc.wait(timeout=60)
    return alertas


def informe(alertas):
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    from matplotlib.backends.backend_pdf import PdfPages

    os.makedirs(SALIDA, exist_ok=True)
    json.dump(alertas, open(os.path.join(SALIDA, "zap-alertas.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    # Una fila por tipo de alerta (ZAP repite la misma alerta por cada URL)
    tipos = {}
    for a in alertas:
        t = tipos.setdefault((a["alert"], a["risk"]), {"urls": set(), "cwe": a.get("cweid"), "solucion": a.get("solution", "")})
        t["urls"].add(a["url"])
    por_riesgo = Counter(r for (_, r) in tipos)
    instancias = Counter(a["risk"] for a in alertas)
    orden = sorted(tipos.items(), key=lambda kv: (RIESGOS.index(kv[0][1]), -len(kv[1]["urls"])))

    figs = []
    # Página 1: resumen
    f, (a1, a2) = plt.subplots(1, 2, figsize=(11.7, 7.2))
    f.subplots_adjust(top=0.64, bottom=0.1)
    f.suptitle("OWASP ZAP · Escaneo pasivo de Brasas OS", fontsize=18, weight="bold")
    for i, r in enumerate(RIESGOS):  # una tarjeta grande por nivel de riesgo
        x = 0.07 + i * 0.222
        f.add_artist(plt.Rectangle((x, 0.74), 0.19, 0.17, transform=f.transFigure, color=COLORES[r]))
        f.text(x + 0.095, 0.84, str(por_riesgo.get(r, 0)), ha="center", va="center", fontsize=34, weight="bold", color="white")
        f.text(x + 0.095, 0.765, f"Riesgo {ES[r].lower()}" if r != "Informational" else "Informativas",
               ha="center", va="center", fontsize=12, color="white")
    vals = [por_riesgo.get(r, 0) for r in RIESGOS]
    a1.bar([ES[r] for r in RIESGOS], vals, color=[COLORES[r] for r in RIESGOS])
    for i, v in enumerate(vals):
        a1.text(i, v + 0.1, str(v), ha="center", weight="bold")
    a1.set_title("Tipos de alerta por nivel de riesgo"); a1.set_ylabel("Tipos de alerta")
    a1.spines[["top", "right"]].set_visible(False)
    inst = [(ES[r], instancias[r], COLORES[r]) for r in RIESGOS if instancias.get(r)]
    if inst:
        a2.pie([i[1] for i in inst], labels=[f"{i[0]} ({i[1]})" for i in inst], colors=[i[2] for i in inst],
               startangle=90, wedgeprops={"width": 0.45, "edgecolor": "white"})
    a2.set_title(f"Instancias encontradas: {len(alertas)}")
    f.text(0.5, 0.02, f"Fecha: {time.strftime('%Y-%m-%d %H:%M')} · Objetivos: {WEB} y {API} · Modo: pasivo (sin ataques)",
           ha="center", fontsize=9, color="#555")
    figs.append(("01-resumen", f))

    # Página 2: alertas por tipo
    f, ax = plt.subplots(figsize=(11.7, max(4, 0.45 * len(orden) + 1.5)))
    nombres = [n if len(n) < 60 else n[:57] + "…" for (n, _), _ in orden][::-1]
    cuentas = [len(t["urls"]) for _, t in orden][::-1]
    ax.barh(nombres, cuentas, color=[COLORES[r] for (_, r), _ in orden][::-1])
    for i, v in enumerate(cuentas):
        ax.text(v + 0.1, i, str(v), va="center", fontsize=9)
    ax.set_title("URLs afectadas por tipo de alerta", fontsize=14, weight="bold"); ax.set_xlabel("URLs")
    ax.spines[["top", "right"]].set_visible(False)
    handles = [plt.Rectangle((0, 0), 1, 1, color=COLORES[r]) for r in RIESGOS]
    ax.legend(handles, [ES[r] for r in RIESGOS], loc="lower right")
    f.tight_layout()
    figs.append(("02-alertas-por-tipo", f))

    # Página 3: tabla detalle (el texto largo se parte en líneas; no se recorta)
    envolver = lambda t, n: textwrap.fill(" ".join(t.split()), n)
    filas = [[ES[r], envolver(n, 40), f"CWE-{t['cwe']}" if t["cwe"] not in (None, "-1", "0") else "—", len(t["urls"]),
              envolver(t["solucion"].split(". ")[0].rstrip(".") or "—", 66)] for (n, r), t in orden]
    lineas = [max(1, fila[1].count("\n") + 1, fila[4].count("\n") + 1) for fila in filas] or [1]
    alto = 0.2 * (sum(lineas) + len(lineas)) + 1.2
    f, ax = plt.subplots(figsize=(11.7, alto)); ax.axis("off")
    tabla = ax.table(cellText=filas or [["—"] * 5], colLabels=["Riesgo", "Alerta", "CWE", "URLs", "Solución sugerida"],
                     loc="upper center", colWidths=[0.1, 0.29, 0.08, 0.05, 0.48], cellLoc="left")
    tabla.auto_set_font_size(False); tabla.set_fontsize(8.5)
    for (fila, col), celda in tabla.get_celld().items():
        celda.PAD = 0.03
        n = 1 if fila == 0 else lineas[fila - 1]
        celda.set_height((0.2 * n + 0.16) / alto)
        celda.set_edgecolor("#d5c8ad")
        if fila == 0:
            celda.set_facecolor("#2a1810"); celda.set_text_props(color="white", weight="bold")
        elif col == 0:
            celda.set_facecolor(COLORES[orden[fila - 1][0][1]]); celda.set_text_props(weight="bold")
    ax.set_title("Detalle de alertas", fontsize=14, weight="bold")
    figs.append(("03-detalle", f))

    pdf = os.path.join(SALIDA, "zap-informe-grafico.pdf")
    with PdfPages(pdf) as doc:
        for nombre, fig in figs:
            fig.savefig(os.path.join(SALIDA, f"zap-{nombre}.png"), dpi=150, bbox_inches="tight")
            doc.savefig(fig, bbox_inches="tight")
            plt.close(fig)
    print(f"5/5 Listo: {pdf}")
    print("   Resumen:", ", ".join(f"{ES[r]}: {por_riesgo.get(r, 0)}" for r in RIESGOS))


if __name__ == "__main__":
    informe(json.load(open(sys.argv[2], encoding="utf-8")) if sys.argv[1:2] == ["--solo-informe"] else escanear())
