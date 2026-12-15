"""Сборка переносимой версии из каталога игры, без внешних пакетов."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

root = Path(__file__).resolve().parent
archive = root / 'Coal-and-Roses-Windows.zip'
entry = (root / 'index.html').read_text(encoding='utf-8')
with ZipFile(archive, 'w', ZIP_DEFLATED) as out:
    out.writestr('Играть.html', entry.replace('<title>', '<base href="game/" />\n  <title>'))
    for name in ['style.css', 'menu.css', 'menu.js', 'atmosphere.css', 'atmosphere.js', 'game.js', 'route.js', 'portraits.js', 'data.js', 'tutorial.js', 'effects.js',
                 'world.js', 'landscape.js', 'profile.js', 'grading.js', 'debug.js', 'sound.js', 'rosa.js', 'CREDITS.md']:
        out.write(root / name, 'game/' + name)
    for asset in sorted((root / 'assets').rglob('*')):
        if asset.suffix in {'.webp', '.jpg', '.png', '.ttf', '.js', '.txt'}:
            out.write(asset, 'game/' + asset.relative_to(root).as_posix())
    out.writestr('Прочти меня.txt', (
        'Уголь и розы · Донбасс\r\n\r\n'
        'Выберите «Извлечь всё» в Проводнике и откройте «Играть.html» из распакованной папки.\r\n'
        'Подойдёт современный Edge, Chrome или Firefox. Интернет не нужен.\r\n'
        'Оставьте папку game рядом с игрой. Для полного экрана нажмите F11.\r\n'
        'Соберите 12 мест и сохраните открытку. При обновлении страницы прогресс сбросится.\r\n'
        'Авторы и лицензии указаны в game/CREDITS.md.\r\n'
    ).encode('utf-8-sig'))
print(archive)
