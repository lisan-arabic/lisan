# Откуда приёмы
Пересказ своими словами. Прочитаны страницы, слайды и записи докладов; видео докладов посмотреть нельзя, поэтому то, что есть только в видео, сюда не вошло. Отметка «вывод» значит, что число подобрано у нас.

## Ходьба, переходы, ноги
| Приём | Кто и где | Как у нас |
|---|---|---|
| Игра задаёт путь, анимация ложится поверх; тело держится не дальше 15 см от точки игры. Цель не самый быстрый отклик, а предсказуемый. Скорость записи +10/−20 % | Simon Clavet, For Honor (Ubisoft). Конспект доклада GDC 2016: https://www.cnblogs.com/corgi/p/5513049.html | Body.yaw догоняет за 0,055–0,1 с |
| Держать носок, когда он почти не движется и близко к земле; отпускать, когда стопа ушла слишком далеко от записи | он же, разбор: https://gamedeveloper.com/programming/most-inspiring-game-animation-tech-talks-of-2016 | Feet, 13 см (вывод) |
| Длину шага менять лучше, чем темп: шаг до 60 %, темп до 15 %. Метки «стопа проходит под тазом» связывают ходьбу и бег. Таз опускается пружиной, если нога не достаёт | Laurent Delayen, Paragon (Epic), там же | общая фаза S.g, hips() |
| Поворот ног отдельно от корпуса, позвоночник делит поворот по костям | документация Epic: https://dev.epicgames.com/documentation/en-us/unreal-engine/pose-warping-in-unreal-engine | Body.apply |
| Вместо смешивания двух записей новая включается сразу, разница гаснет. 12 мкс против 30 | David Bollo, Gears of War 4: https://history.siggraph.org/wp-content/uploads/2022/09/2017-Talks-Bollo_High-Performance-Animation-in-Gears-of-War-4.pdf | Inertia |
| Формулы пружин через время половины пути; затухание разницы пружиной вместо многочлена | Daniel Holden: https://theorangeduck.com/page/spring-roll-call | part, Spring, Inertia |
| Закрепление стоп это последнее средство; сначала точность записей и плавное подтягивание тела. Ограничить подтягивание долей от скорости | он же: https://theorangeduck.com/page/code-vs-data-driven-displacement | предел 13 см |
| Запись говорит, когда стопа встаёт, код говорит куда. Луч от колена вниз, таз подстраивается. Отпустили кнопку: в окне времени решается, шаг или переступание. Скорость поворота по кривой от скорости хода. Тянуть тело к точке только пока стопы в воздухе | Paul van Grinsven, Horizon Zero Dawn (Guerrilla), слайды GDC 2017: https://www.slideshare.net/slideshow/player-traversal-mechanics-in-the-vast-world-of-horizon-zero-dawn/72897525 | contacts, переступание |
| IK стоп не выключать: тогда нет щелчков. Таз по нижней стопе. Моменты опоры считать заранее | Joakim Hagdahl: https://sites.google.com/view/realtime-animation-tips/tutorials/animation-stepping-stones | body() |
| Думать наборами: направления, скорости, ведущая нога. Стойки по важности: одышка важнее дождя, дождь важнее покоя | Jonathan Colin (Guerrilla): https://80.lv/articles/animation-details-in-character-movements/ | tired |
| Обычная игра даёт 4,5 м/с за 10 кадров, Red Dead Redemption 2 разгоняет медленнее и платит за это откликом | Dan Lowe о RDR2: https://www.cartoonbrew.com/educational/an-analysis-of-animation-systems-in-red-dead-redemption-2-166968.html | 4,3 м/с за 0,66 с |
| Бег: голова отстаёт от удара стопы на пару кадров, плечи против таза, стороны не близнецы | Jason Zirpolo (Nox, Westwood): https://gamedeveloper.com/art/animating-the-run-cycle | записи + Body |
| Части тела не начинают и не кончают вместе; конец движения не отнимает управление; не давать полную скорость мгновенно, показать толчок и наклон | Jonathan Cooper, глава книги Game Anim: https://www.gamedeveloper.com/production/the-12-principles-of-animation-in-video-games | pitch |
| Постоянная стойка нейтральна, приметный жест только изредка. Одышку смешивать по времени бега | Jon Maine (Avalanche): https://gamesradar.com/deceptively-complex-art-doing-nothing-standing-around | Body.step |

## Машина, предметы
- Пассажир без физической куклы: цепь позвоночника на пружинной жёсткости, своей для вперёд-назад, вбок и вверх; кисти держит IK. Hyojong Shin, Ubisoft Reflections, SIGGRAPH 2019: https://www.slideshare.net/HyojongShin/a-ragdollless-approach-to-physics-animations-of-characters-in-vehicles
- Точка выравнивания в записи, вес выравнивания ведёт аниматор, выравнивать весь жест, а не только подход. Точки хвата хранит предмет. Hagdahl: https://sites.google.com/view/realtime-animation-tips/tutorials/animation-interacting-with-the-world
- Посадка: 26 из 30 человек ставят внутрь сначала одну ногу, 4 садятся и заносят обе. Shippen и May: https://www.movella.com/hubfs/Downloads/Research%20papers/shippen_may.pdf. В статье это левая нога; что это ближняя к машине, наш вывод.
- Руки заняты, дверь открывают бедром; движение зависит от того, как его начали и чем продолжат. Mike Jones, GTA 6: https://techradar.com/gaming/there-are-close-to-a-thousand-animation-sets-for-ambient-activities-how-rockstars-gameplay-animation-makes-gta-6-a-fully-living-and-breathing-world-from-breathtaking-foot-chases-to-details-like-how-characters-open-a-door

## Разговор и толпа
- The Witcher 3: около 2400 готовых движений, жест накладывается добавкой только на нужную часть тела, моменты берутся из ударений голоса, взгляд ведёт за собой позу. https://www.pcgamer.com/most-of-the-witcher-3s-dialogue-scenes-was-animated-by-an-algorithm и https://cgworld.jp/feature/1603-gdc2016-02-2.html (35 стоек на тип людей, взгляд: глаза, голова, тело)
- Жест начинается в среднем за 0,64 с до своего слова, удар жеста за 0,19 с, разброс большой. ter Bekke, Drijvers, Holler 2024: https://pure.mpg.de/pubman/item/item_3565972_2/component/file_3565973/TerBekke_Drijvers_Holler_2024_hand%20gestures%20have....pdf
- Assassin's Creed Unity, François Cournoyer: до 12 м полные люди (не больше 40), 12–40 м упрощённые, дальше 11 костей и около 2000 граней, кисти неподвижны. https://game.watch.impress.co.jp/docs/news/20150307_691715.html
- Одинаковую внешность замечают намного легче, чем одинаковую походку; помогают цвет, поворот и движение. McDonnell и др.: https://history.siggraph.org/?p=112831
- Смотрят на голову и верх тела, поэтому разнообразие вкладывать туда: шапки, рисунок верха. https://www.tara.tcd.ie/items/9ffa2d7e-2a7a-4da5-8082-071b60ca0471
- Нрав прохожего решает, как он ответит: вспыльчивость, место, что видел, как с ним обошлись. Rockstar о GTA 6: https://www.creativebloq.com/news/rockstar-art-directed-600-000-animations-so-that-gta-6s-passers-by-feel-like-real-people

## Человек в жизни
- Фазы шага и колено 15°: https://now.aapmr.org/biomechanics-normal-gait/ ; ход центра тяжести 5 и 6 см: https://ouhsc.edu/bserdac/dthompso/web/gait/knmatics/gait.htm
- Голова раньше корпуса на 0,2–0,6 с, отходит на 13–40° от направления, скорость в повороте падает: https://link.springer.com/article/10.1007/s00221-008-1525-3
- Руки против ног гасят вращение тела; с прижатыми руками идти на 12 % труднее. Collins 2009: https://pmc.ncbi.nlm.nih.gov/articles/PMC2817299
- Перед шагом вес уходит на опорную ногу: https://pmc.ncbi.nlm.nih.gov/articles/PMC5696609
- Шаг переходит в бег около 2,0–2,2 м/с, у взрослых примерно 140 шагов в минуту: https://pmc.ncbi.nlm.nih.gov/articles/PMC8629136

## Скорость
- Three.js: сотни людей упираются в обновление костей на процессоре, а не в видеокарту; помогают общий скелет, редкое обновление дальних и рисование одним вызовом: https://discourse.threejs.org/t/optimization-of-large-amounts-100-1000-of-skinned-meshes-cpu-bottlenecks/58196
- Одна сетка на человека, 2–3 материала, до 4 костей на точку: https://docs.unity3d.com/2020.1/Documentation/Manual/ModelingOptimizedCharacters.html

## Чего прочитать не удалось
Доклады о движении в The Last of Us Part II и о походке Артура в Red Dead Redemption 2, а также доклад David Rosen (Overgrowth) есть только видео. Приёмы из них сюда не записаны.
