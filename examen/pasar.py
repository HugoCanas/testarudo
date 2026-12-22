"""Le pone el examen a Hermes: python pasar.py CARPETA [celdas|flujo ...]. Las copias rotas tienen que estar servidas en el 5300.

CARPETA guarda el registro de cada app. Tiene que estar fuera de este proyecto: Hermes trabaja ahí y no debe ver las respuestas.
"""
import json
import os
import subprocess
import sys
import time
from pathlib import Path

HERMES = r"D:\IA\hermes\hermes-agent\.hermes\bin\hermes.exe"
APPS = {"celdas": "una hoja de cálculo en español, con fórmulas como =SUMA(A1:A3)",
        "flujo": "un tablero de tareas con tarjetas, filtros y estadísticas"}
ENCARGO = Path(__file__).with_name("encargo.md").read_text(encoding="utf-8")

salida = Path(sys.argv[1]).resolve()
for app in sys.argv[2:] or APPS:
    dentro = salida / app
    dentro.mkdir(parents=True, exist_ok=True)
    (dentro / "encargo.md").write_text(ENCARGO.replace("{que}", APPS[app]).replace("{url}", f"http://127.0.0.1:5300/{app}/"), encoding="utf-8")
    empieza = time.time()
    with open(dentro / "registro.jsonl", "wb") as registro, open(dentro / "errores.txt", "wb") as errores:
        subprocess.run([HERMES, "chat", "-Q", "--query-file", "encargo.md", "-s", "dogfood", "-t", "browser,terminal,skills,todo",
                        "--max-turns", "150", "--format", "stream-json"],
                       cwd=dentro, stdout=registro, stderr=errores, env={**os.environ, "HERMES_HOME": r"D:\IA\hermes\datos", "BH_RECORD": "1"})
    eventos = [json.loads(l) for l in open(dentro / "registro.jsonl", encoding="utf-8") if l.startswith("{")]
    fin = eventos[-1] if eventos else {}
    print(f"{app}: {(time.time() - empieza) / 60:.1f} min, {sum(e['type'] == 'tool_use' for e in eventos)} acciones, salida {fin.get('exit_code')}, sesión {fin.get('session_id')}", flush=True)
