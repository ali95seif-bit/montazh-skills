# Ежедневный ролик про монтаж

`make.py` собирает ролик по `story.json`: `python3 make.py story.json out/ролик.mp4 <корень репозитория>`. Образец: `example.json`.
Тему дня печатает `python3 topic.py`: темы идут по дате (Бишкек) и повторяются только через 60 дней.
Озвучка по желанию: `python3 voice.py story.json voice.mp3 <начало каждой сцены в секундах>` добавляет голос в `story.json`, потом обычный `make.py`.
