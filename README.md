# تمام (Tamam)

أداة تاسك مانجمنت للأكونت: تاسكات بمسؤول وميعاد، سجل "بلّغت مين بإيه وإمتى" بتأكيد استلام، روتين يومي لكل مجموعة، تتبع وقت كل تاسك، ولوحة لليدرز.

## الملفات
- `index.html`, `style.css`, `config.js`, `core.js`, `app1.js`, `app2.js`, `extras.js`, `lifecycle.js`, `app3.js`: الموقع (بيترفع على Cloudflare).
- `apps-script/Code.gs`: الباك إند (بيتلصق في Apps Script بتاع شيت جوجل جديد).
- `core.js` هو قواعد الأداة كلها، ونفس الملف موجود جوه `Code.gs`. أي تعديل في القواعد يتعمل في `core.js` وبعدين `cat gs-head.js core.js > apps-script/Code.gs`.

## التشغيل (مرة واحدة)
1. اعمل Google Sheet جديد باسم "Tamam Tasks".
2. Extensions > Apps Script، امسح الموجود والصق `apps-script/Code.gs` كله واحفظ.
3. اختار الدالة `setup` ودوس Run ووافق على الصلاحيات. هتلاقي التابات اتعملت وإنت متسجل Owner في تاب Team.
4. في تاب Team غيّر الاسم "Owner" لاسمك، وضيف الفريق (أو شغّل `importTeamFromScorecard` مرة عشان ينقل الأسماء والإيميلات من روستر السكوركارد، وبعدها راجع المجموعة والصلاحية لكل واحد).
5. Deploy > New deployment > Web app، Execute as: Me، Who has access: Anyone. انسخ اللينك اللي آخره `/exec`.
6. حط اللينك في `config.js` مكان `sheetUrl: ""` وارفع الموقع على Cloudflare.

طول ما `sheetUrl` فاضي الموقع بيشتغل كنسخة تجريبية بأسماء مش حقيقية.

## اللايف سايكل (للتيم ليدرز والمسؤولين بس)
صفحة "اللايف سايكل" بتمشي على الـ Agent Lifecycle SOP (https://mohamedomar00700-sudo.github.io/qa-scorecard-/lifecycle/):
- **أكونت**: اسمه، مين صاحب كل دور (HR، L&D، Quality، الأوبريشن، WFM/RTM)، إيميلات IT/RTM/HR/Quality/TL/AM، مين بيعمل يوزرز اللايف، سيستمز الموجتين، وعلامات الـ Account Pack من A1 لـ A9.
- **باتش**: المواعيد الأربعة (التدريب، الشادوينج، النستنج، السيرتفيكيشن) والإيجنتس. أول ما يتعمل، تاسكات كل مرحلة بتتولد لوحدها لأصحابها بمواعيدها (أيام شغل من غير الجمعة والسبت). لو غيرت المواعيد، التاسكات المفتوحة بتتحرك معاها.
- **حالة الإيجنت**: سيرتفايد أو ساب التدريب أو خرج بتعمل تاسكات المتابعة والإيميلات بتاعتها لوحدها (الخروج لازم سبب).
- **الإيميلات الجاهزة**: طلب أكسس التدريب، تسليم الباتش، أكسس اللايف، إيميل النستنج للـ RTM، ترشيح السيرتفيكيشن، تحويل لبرودكشن، قفل الأكسس. تتفتح في Outlook أو تتنسخ.
- **الجيتس**: كل مرحلة بتتقفل لما تاسكاتها تخلص، أو باستثناء مكتوب سببه.
البيانات في تابين **Accounts** و **Batches** في نفس الشيت (بيتعملوا لوحدهم).

## الصلاحيات
- member: بيشوف تاسكاته واللي اتبلغ بيه وروتينه بس.
- lead: بيشوف كل الفريق واللوحة وبيدير الروتين.
- owner: بيدير الأسماء والإعدادات.

## الخصوصية
الموقع نفسه مفيهوش أي بيانات. الأسماء والتاسكات كلها في الشيت بس. متحطش `config.js` اللي فيه اللينك ولا أي أسماء في repo عام.

## الدوري (النقط والترتيب)
النقط بتتحسب في `core.js` (دالة `league`) من الأوقات المسجلة بس: تأكيد استلام في وقت التذكير +2، تاسك من حد تاني خلصت +5، في ميعادها +5، اتعتمدت من أول مرة +3، بند روتين في ميعاده +2 (بعده +1)، يوم روتين كامل +5، تأكيد تبليغ بسرعة +1.
التاسكات اللي الواحد بيديها لنفسه مالهاش نقط، مفيش خصم، والترتيب جوه المجموعة وبيبدأ من الأول كل أسبوع (من السبت). مسؤول الأداة يقدر يوقفه أو يخلي الأعضاء يشوفوا أول 3 بس من الإعدادات.

## اختصارات
- اكتب التاسك في السطر اللي فوق: `@اسم` مين، `بكرة 3م` أو `بعد ساعة` أو `آخر الشيفت` إمتى، `!` مهم، `!!` عاجل، `30د` الوقت، `#Quality` النوع، وبعدين Enter.
- Ctrl+K أو / للبحث في كل حاجة.

## الأساسيات الاحترافية (ديسمبر 2026)
- **السحب والإفلات**: في عرض الأعمدة اسحب الكارت لعمود تاني (على الموبايل دوس مطوّل واسحب). "شغّال" بتشغّل التايمر، "مستني" بتسأل مستني مين، "خلصت" بتقفلها أو بتعتمدها، و"جديدة" بترجعها وبتوقف التايمر.
- **الجدول**: عرض رابع زي الإكسل: ترتيب بأي عمود، تجميع بالمسؤول أو الحالة أو النوع أو الأولوية أو اليوم، والأولوية والميعاد بيتعدلوا من الجدول على طول (لصاحب التاسك والليدرز).
- **التاسكات المتكررة**: كل يوم شغل، كل أسبوع أو أسبوعين في أيام معينة، كل شهر في يوم معين، أو "أول/آخر أحد في الشهر". النسخة الجاية بتتعمل لوحدها أول ما دي تخلص أو تتخطى بسبب (مش بتتراكم لو اتأخرت). الإلغاء بيوقف التكرار. من الكتابة السريعة: `كل أحد`، `كل يوم`، `كل أسبوع`، `كل شهر`.
- **المنشن والجرس**: اكتب `@` في التعليق واختار الاسم؛ اللي اتذكر بيشوف التاسك، بيوصله إيميل، وبيظهرله تنبيه. الجرس فوق بيجمع كل اللي يخصك في آخر أسبوعين (تاسك جديدة، تعليق، منشن، خلصت، اتعتمدت، اترجعت، تبليغ).

## التحفيز (ديسمبر 2026)
- **نعناع**: رفيق كل واحد في صفحة "يومي"، كوباية شاي بتتملي كل ما تخلّص تاسك أو بند روتين. وشه بيتغير: مبسوط، مركز (والتايمر شغال بيطلع بخار)، قلقان (لو فيه متأخر)، نعسان (لو مفيش حاجة)، وبيحتفل بأول تاسك في اليوم. بيكسب ورقة نعناع (3 أيام روتين ورا بعض)، شريحة لمون (5)، صينية (10)، ونجمة لبطل الأسبوع اللي فات. كل واحد يقدر يخبيه، ومسؤول الأداة يوقفه للكل من الإعدادات.
- **هرم الفريق**: هدف الفريق بقى هرم 21 حجر بيتبني مع نسبة التاسكات اللي خلصت في ميعادها، والعلم بيطلع لما نوصل للهدف.
- **شكرًا يا زميلي**: كل واحد يقدر يشكر زميل (3 مرات في الأسبوع، مرة لنفس الشخص في اليوم) بسبب مكتوب، والشكر بيظهر للفريق كله في الدوري واللي اتشكر بياخد 3 نقط (لحد 5 شكر في الأسبوع). تاب جديد في الشيت اسمه **Kudos** بيتعمل لوحده.

## خطتي وملخص اللوحة (ديسمبر 2026)
- **صندوق الوارد** (صفحة "خطتي"): اكتب أي فكرة وادوس Enter. بتفضل عندك بس (مش بتظهر في التاسكات ولا الأرقام) لحد ما تدوس "رتّبها" وتختار مين وإمتى والأولوية والتكرار، أو تمسحها.
- **مخطط اليوم**: اسحب تاسكاتك على ساعات اليوم (من ساعة بداية الشغل لآخره في الإعدادات)، أو اختار الساعة من جنب التاسك. حجم الكارت على قد الوقت المتوقع، وخط أحمر للساعة دلوقتي، وتقدر تخطط لبكرة. الخطة ملاحظة خاصة بيك ومش بتتسجل في سجل التاسك.
- **ملخص اللوحة** (لليدرز، فوق صفحة اللوحة): ماشي / مستني حد / مستني اعتماد / متأخر في شريط واحد، وجمل قصيرة بأهم حاجة (مين عليه متأخر أكتر، أطول حاجة مستنية)، و**ضغط الشغل**: الوقت المتوقع الباقي لكل واحد خلال 7 أيام من 6 ساعات شغل في اليوم، مع اقتراح تحوّل من مين لمين.

## Look (Tech Source theme)
- `theme.css` (after `style.css`) carries the Tech Source colours: navy #001C54, deep blue #0B3F74, blue #1268B3, sky #2484C6, orange #FF6B1A.
- `gfx.js` (loaded last) draws the 3D-style graphics in SVG: Mint the tea glass, the stone pyramid, the league trophy, page emblems, stat icons and the sign-in screen. It only changes how things are drawn.
- `assets/` holds the Tech Source logo (white for dark panels, navy mark for the phone top bar).

## v9: guide, suggestions, alerts

- **First-run tour** per person (the `?` button in the top bar brings it back) and a short, dismissible line at the top of each page.
- **Suggested steps by task kind** (`guide.js` → `STEP_TPL`): cancel a day off, leave, shift change, AUX, absence, complaint, booking, offer, client request, coaching, calibration, Odoo errors, report, new batch, system issue, meeting. Shown in the new-task window as you type and in the task sheet of a task with no steps. Each can also open a follow-up task for another group (RTM, Quality, Operations). Steps can be edited or removed.
- **Delete a task sent by mistake** (creator or owner), kept in the record as `deleted` and hidden everywhere.
- **Overview range**: today, 7 days, 30 days, one picked day, or from / to. A per-group table (open, late, unconfirmed, done, on time, workload, last 7 days).
- **Any expected time** (minutes, hours or work days) and repeats every N days or every N weeks.
- **Alerts on computer and phone** (`sw.js`, `manifest.webmanifest`): new things, mentions, finished tasks (and by whom), confirmations, due soon, late, routine items, and optionally the whole team for leads. Each person picks what they want (saved per device). Alerts arrive while Tamam is open, even in a background tab; when the browser is closed, the existing emails still go out. Installable as an app.
- The account name (Setup → current account, or the first active Lifecycle account) shows for everyone.
