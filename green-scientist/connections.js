/* Green Scientist — the science map: big ideas and how the classes connect.
 * Each link joins two modules (by id) through one big idea. Add links when you add a class.
 */
(function () {
  'use strict';
  GS.ideas = [
    { id: 'newton', e: '🔁', name: 'ניוטון: פעולה ותגובה', color: '#2f66c0' },
    { id: 'air', e: '🌬️', name: 'אוויר ולחץ', color: '#5a4fcf' },
    { id: 'electric', e: '⚡', name: 'חשמל', color: '#e0a800' },
    { id: 'light', e: '💡', name: 'אור', color: '#d18b00' },
    { id: 'matter', e: '🧊', name: 'מצבי החומר', color: '#3b7fc4' },
    { id: 'space', e: '🪐', name: 'חלל', color: '#c1440e' }
  ];

  GS.links = [
    { a: 'newton-boomerang', b: 'hovercraft', idea: 'newton', text: 'מאוורר הדחף של הרחפת דוחף אוויר אחורה, והאוויר דוחף אותה קדימה: בדיוק החוק השלישי של ניוטון שלמדנו עם הבומרנג.' },
    { a: 'newton-boomerang', b: 'space-mars', idea: 'newton', text: 'רקטות שטסות למאדים עובדות בפעולה ותגובה: דוחפות גזים למטה ועולות למעלה. ועל מאדים טס מסוק קטן, אינג׳נואיטי, עם להבים כמו של המסוק מהמפגש על הבומרנג.' },
    { a: 'newton-boomerang', b: 'light', idea: 'newton', text: 'אייזק ניוטון לא חקר רק תנועה. הוא גם גילה בעזרת מנסרה שהאור הלבן עשוי מכל צבעי הקשת.' },
    { a: 'newton-boomerang', b: 'vacuum', idea: 'air', text: 'גם המסוק וגם צינור ונטורי משתמשים באוויר שזורם: הלהבים דוחפים אוויר למטה, ובצינור הצר האוויר המהיר יוצר לחץ נמוך.' },
    { a: 'vacuum', b: 'hovercraft', idea: 'air', text: 'בואקום יש לחץ נמוך, ומתחת לרחפת יש לחץ גבוה! בשני המקרים האוויר דוחף מהמקום שבו הלחץ גבוה למקום שבו הוא נמוך.' },
    { a: 'vacuum', b: 'space-mars', idea: 'air', text: 'בחלל יש ואקום, ולכן אסטרונאוט שיגיע למאדים צריך חליפת חלל, והבית שם צריך להיות סגור ומלא אוויר.' },
    { a: 'dry-ice', b: 'vacuum', idea: 'air', text: 'הנר בצנצנת שרף חמצן ויצר פחמן דו־חמצני, אותו גז שממנו עשוי קרח יבש.' },
    { a: 'dry-ice', b: 'space-mars', idea: 'matter', text: 'בקטבים של מאדים יש קרח יבש! בחורף חלק מהאוויר של מאדים קופא, ובאביב הוא עובר המראה וחוזר להיות גז.' },
    { a: 'dry-ice', b: 'lightning', idea: 'matter', text: 'למדנו על מוצק, נוזל וגז. הברק עשוי ממצב רביעי של חומר: פלזמה, כמו הקווים הסגולים בכדור הפלזמה.' },
    { a: 'dry-ice', b: 'light', idea: 'light', text: 'צמחים לוקחים פחמן דו־חמצני מהאוויר, ובעזרת אור השמש מכינים ממנו מזון.' },
    { a: 'circuit', b: 'lightning', idea: 'electric', text: 'בשניהם אלקטרונים עוברים ממקום "צפוף" למקום "פחות צפוף". במעגל החשמלי זה קורה בחוט, ובברק זה קורה בבת אחת דרך האוויר.' },
    { a: 'circuit', b: 'light', idea: 'electric', text: 'נורה הופכת חשמל לאור, ופאנל סולארי עושה את ההפך: הופך אור לחשמל.' },
    { a: 'light', b: 'lightning', idea: 'light', text: 'קודם רואים את הברק ורק אחר כך שומעים את הרעם, כי האור מהיר הרבה יותר מהקול.' },
    { a: 'light', b: 'space-mars', idea: 'space', text: 'הירח לא מאיר בעצמו, הוא מחזיר את אור השמש. ולאור השמש לוקח בערך 8 דקות להגיע אלינו.' },
    { a: 'circuit', b: 'space-mars', idea: 'space', text: 'אטום דומה קצת למערכת השמש: באמצע הגרעין (כמו השמש), ומסביב מסתובבים אלקטרונים (כמו כוכבי לכת).' },
    { a: 'lightning', b: 'space-mars', idea: 'space', text: 'גם על צדק ועל שבתאי יש סופות ענק עם ברקים.' }
  ];
})();
