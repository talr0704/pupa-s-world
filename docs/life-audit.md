# מפת המשחק וביקורת לפני פיתוח
בסיס הבדיקה הוא 7851dfc. הממצאים מתארים את הקוד לפני השינויים. קיום מסך אינו הוכחה שהמשחק בו נבדק מקצה לקצה.

| תחום | קבצים אחראים | מה קיים ומה דורש טיפול |
|---|---|---|
| פתיחה | index.html, new-player.html, game.html, game/onboarding.js, game/onboarding.css | סרטון מסופק, דמות, בית ומקצוע נשמרים. הכניסה הראשית מאפסת תצוגה זמנית. חסרים פתיח מקצועי ויעד ראשון |
| בית | game/game.js, game/game.css, game/room-navigation.js, game/furniture-session.js, game/room-editor.js, game/wardrobe.js | תנועה, ספה, שטיח, ארון ודלת לרחוב. מומו נוצר ומוסתר. מנגנון המנוחה שלו מיותר בבית |
| רחוב | world.html, game/world/world.js, game/world/world.css, game/world/street.js | שער גינה, חנויות, דלתות, ארנק ולוח מאויר. לולה הולכת ומומו עומד. הלוח מוכר מלאי לפי המקצוע בלבד |
| שיחות | game/story/dialog.js, game/story/first-meeting.js, game/world/street-chat.js, assets/story/first-cake.json | מתנת היכרות, משימת תותים ואפייה. חסרה מסירת העוגה למומו בשיחה ברחוב |
| גינה | game/farming/garden.js, game/farming/strawberries.js, game/farming/watering.js, game/farming/harvesting.js, game/garden-round.js | השקיה וקטיף בשלוש ערוגות ומשחק תפיסה. הקבלות קבועות והערוגות נעולות מחוץ למשימה |
| מטבח | bakery.html | עשרה מתכונים. רק העוגה מעדכנת מלאי, ללא צריכת תותי הסיפור. הודעות שכר בלי זיכוי מקביל |
| מתפרה | tailor.html, game/sewn-storage.js, game/wardrobe.js | תפירה וארון ב־IndexedDB. מלאי מסחרי רק למעצבת. קיצור QA קיים |
| שירותים | salon.html, game/salon.js, game/salon-round.js, game/salon-progress.js, manicure.html, game/manicure/app.js, game/manicure/storage.js | לקוחות, שיער, אלבום, צביעה ומדבקות. מטבעות משותפים, ספירת עבודה תלויה במקצוע |
| נתונים | game/progress/state.js, game/progress/store.js | popaProgressV1, העתק תאימות popaWorldV1, קבלות, מטבעות, משימה ומלאי. חסרים הזמנות פעילות, ניסיון, מוניטין וחברויות |
| תשתית | shared/loading.js, loading.html, shared/scene-motion.js, assets/catalog.json, studio/, tests/ | טעינה אחרי שנייה, עורך סצנות, קטלוג ובדיקות. גרסאות legacy ומנועי game/baking ו־game/tailor אינם דפי החנויות הפעילים |

## סדר עבודה וקבצי שינוי
1. לתקן כניסה ושיחה ב־index.html וב־game/onboarding.js, להסיר את המפגש מהבית ב־game/game.js ולחבר תנועה ב־game/world/world.js וב־game/story/first-meeting.js.
2. להרחיב את game/progress/state.js ו־game/progress/store.js בהדרגה. לשמור על גרסה 1, שמירות קיימות וקבלות חד־פעמיות.
3. לחבר את bakery.html, tailor.html, game/farming/strawberries.js, game/farming/garden.js, game/salon.js ו־game/manicure/storage.js ללוח ב־world.html וב־game/world/world.js ו־game/world/world.css.
4. לחבר תגובות חוזרות ב־game/world/street-chat.js וב־game/story/first-meeting.js ולבדוק את מסירת הסיפור, הפסטיבל והשמירה ב־tests/.
5. לעדכן הפניות מטמון בדפי המשחק ובמודולים התלויים.

## סיכונים
אין לאחד אוטומטית משחק ניסיון ושמירה קבועה. תצוגה זמנית שנמחקה אינה ניתנת לשחזור. שמירת פריטי לבוש ומלאי בשני מאגרים אינה אטומית. יש להפריד בין עיצוב שניתן ללבוש לבין עותק למסירה. יש להגן על תותים ועוגה של המשימה, על עבודות שירות ששולמו ועל הזמנות שכבר נמסרו. במצב אחסון חסום ההתקדמות זמנית. פתיחת כמה לשוניות בו זמנית עלולה לגרום לדריסת שינויים.
