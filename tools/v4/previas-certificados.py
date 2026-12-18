#!/usr/bin/env python3
"""Gera as prévias (webp) dos certificados para o pop-up da home.

Cada página de cada PDF em certificados/ vira certificados/previas/<slug>-<n>.webp.
O slug sai do caminho do PDF (mesma regra de slugCert() no build.mjs).
As medidas vão para previas-certificados.json, ao lado deste script.
Rodar de novo só quando entrar ou mudar certificado:  python3 tools/v4/previas-certificados.py
"""
import json
import re
import subprocess
import tempfile
import unicodedata
from pathlib import Path

from PIL import Image

RAIZ = Path(__file__).resolve().parents[2]
CERT = RAIZ / 'certificados'
SAIDA = CERT / 'previas'
LADO = 1500  # maior lado em px
# A Microsoft entrega o certificado deitado dentro de uma página A4 em pé: a prévia gira para ler direito.
DEITADOS = ('Microsoft/Conquistas/', 'Microsoft/Roteiro de aprendizagem/', 'Microsoft/Desafios/')


def slug(rel: str) -> str:
    s = unicodedata.normalize('NFD', rel).encode('ascii', 'ignore').decode().lower()
    s = re.sub(r'\.pdf$', '', s)
    return re.sub(r'[^a-z0-9]+', '-', s).strip('-')


def main():
    SAIDA.mkdir(exist_ok=True)
    medidas = {}
    for velho in SAIDA.glob('*.webp'):
        velho.unlink()
    for pdf in sorted(CERT.rglob('*.pdf')):
        rel = str(pdf.relative_to(CERT))
        nome = slug(rel)
        with tempfile.TemporaryDirectory() as tmp:
            subprocess.run(['pdftoppm', '-r', '150', '-png', str(pdf), f'{tmp}/p'], check=True)
            for i, png in enumerate(sorted(Path(tmp).glob('p-*.png')), 1):
                img = Image.open(png).convert('RGB')
                if rel.startswith(DEITADOS):
                    img = img.rotate(-90, expand=True)
                img.thumbnail((LADO, LADO), Image.Resampling.LANCZOS)
                destino = SAIDA / f'{nome}-{i}.webp'
                img.save(destino, 'WEBP', quality=80, method=6)
                medidas.setdefault(nome, []).append([img.width, img.height])
                print(f'{destino.relative_to(RAIZ)}  {img.width}x{img.height}  {destino.stat().st_size // 1024} KB')
    # medidas ficam em tools/ (não vai para o ar); o build lê daqui para pôr width/height nas imagens
    (Path(__file__).with_suffix('.json')).write_text(json.dumps(medidas, indent=1))


if __name__ == '__main__':
    main()
