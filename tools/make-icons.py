# Genera los iconos de la app (pantalla de inicio del iPhone y manifiesto).
from PIL import Image, ImageDraw
import os

os.makedirs("public/icons", exist_ok=True)


def icon(size, path, pad=0.0):
    s = size * 4  # dibujar grande y reducir para suavizar bordes
    img = Image.new("RGB", (s, s), "#f3ece0")  # crema
    d = ImageDraw.Draw(img)
    p = int(s * pad)
    # Colina salvia
    d.ellipse([p - s * 0.2, s * 0.55, s - p + s * 0.2, s * 1.4], fill="#9caf88")
    # Parcela terracota
    d.rounded_rectangle([s * 0.3, s * 0.66, s * 0.7, s * 0.8], radius=s * 0.03, fill="#b86b4b")
    # Brote
    d.rectangle([s * 0.49, s * 0.46, s * 0.51, s * 0.67], fill="#5f7a4f")
    d.ellipse([s * 0.36, s * 0.38, s * 0.5, s * 0.5], fill="#6f8f5a")
    d.ellipse([s * 0.5, s * 0.33, s * 0.66, s * 0.47], fill="#6f8f5a")
    img = img.resize((size, size), Image.LANCZOS)
    img.save(path)


icon(180, "public/icons/apple-touch-icon.png")
icon(192, "public/icons/icon-192.png")
icon(512, "public/icons/icon-512.png")
icon(512, "public/icons/icon-512-maskable.png", pad=0.08)
print("iconos generados")
