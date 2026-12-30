/**
 * Every word the interface says, in both languages.
 *
 * The English is written first and the Arabic is written as Arabic, not as a
 * translation of the English sentence: same meaning, the way an Arabic
 * interface would say it. A test checks that the two sides have the same keys,
 * so a new string cannot ship in one language only.
 */

export const STRINGS = {
  en: {
    'app.name': 'muhandis',
    'app.tagline': 'Photograph an engineering problem. Get the solution, step by step, in Arabic and English, then practice it.',
    'nav.solve': 'Solve',
    'nav.history': 'History',
    'nav.settings': 'Settings',
    'lang.switch': 'العربية',
    'lang.label': 'Interface language',

    'welcome.title': 'Start with a photo of the problem',
    'welcome.body': 'A problem sheet, a circuit, a mechanism, a lab reading. muhandis reads the picture, solves it step by step, explains each step in Arabic and English, and writes three practice questions on the same concept.',
    'welcome.keyTitle': 'One thing first: your own Gemini key',
    'welcome.keyBody': 'Solving runs on Google Gemini with a key you paste in Settings. The key stays in this browser, it is never sent to us and never stored in the project. Until you add one, you can open the worked example to see exactly what a solution looks like.',
    'welcome.getKey': 'Get a key from Google AI Studio',
    'welcome.addKey': 'Add your key',
    'welcome.example': 'Open the worked example',

    'solve.drop': 'Drop a photo here',
    'solve.dropSub': 'JPEG or PNG, one problem per photo. The picture is sent to Google with your key and is not kept anywhere else.',
    'solve.pick': 'Choose a photo',
    'solve.camera': 'Take a photo',
    'solve.notes': 'Anything the photo does not show (optional)',
    'solve.notesPlaceholder': 'For example: the question is part b, the beam is steel, g = 9.81',
    'solve.run': 'Solve it',
    'solve.running': 'Reading the photo and solving',
    'solve.runningHint': 'This takes ten to forty seconds on Gemini. The steps appear as soon as the whole answer is back.',
    'solve.again': 'New problem',
    'solve.retry': 'Try again',
    'solve.error': 'The request failed',
    'solve.noKey': 'Add your Gemini key in Settings first.',
    'solve.sample': 'Sample solution, not solved from your photo',

    'view.both': 'Both',
    'view.english': 'English',
    'view.arabic': 'Arabic',
    'view.label': 'Show the explanation in',

    'solution.problem': 'The problem',
    'solution.given': 'What the problem gives',
    'solution.concept': 'The concept',
    'solution.steps': 'Working',
    'solution.answer': 'Answer',
    'solution.checks': 'Checks',
    'solution.assumptions': 'Assumptions',
    'solution.practice': 'Practice on the same concept',
    'solution.showAnswer': 'Show the answer',
    'solution.hideAnswer': 'Hide the answer',
    'solution.symbol': 'Symbol',
    'solution.value': 'Value',
    'solution.unit': 'Unit',
    'solution.quantity': 'Quantity',
    'solution.step': 'Step',

    'history.title': 'Past solutions',
    'history.empty': 'Nothing yet. Solve a problem and it is kept here, on this device.',
    'history.open': 'Open',
    'history.delete': 'Delete',
    'history.clear': 'Clear all history',
    'history.confirmClear': 'Delete every saved solution on this device?',
    'history.count': 'saved on this device',

    'settings.title': 'Settings',
    'settings.key': 'Gemini API key',
    'settings.keyHint': 'Starts with AIza. Stored in this browser only.',
    'settings.model': 'Model',
    'settings.modelHint': 'Flash is fast and free-tier friendly. Pro is slower and better on hard problems.',
    'settings.save': 'Save',
    'settings.remove': 'Remove key',
    'settings.test': 'Test the key',
    'settings.testing': 'Testing',
    'settings.testOk': 'The key works.',
    'settings.testBad': 'That key was refused.',
    'settings.saved': 'Saved in this browser.',
    'settings.privacy': 'What is sent to Google',
    'settings.privacyBody': 'When you press Solve, the photo (resized to at most 1600 px), the optional note you typed, and the instructions that shape the answer are sent to Google Gemini with your key. Nothing else leaves this device: your history, your thumbnails and your settings stay in this browser. Google handles the request under its own API terms.',
    'settings.danger': 'Stored on this device',
    'settings.clearHistory': 'Delete history',
    'settings.historySize': 'History uses',
    'settings.install': 'Install the app',
    'settings.installHint': 'Install it from the browser menu, or press the button when the browser offers it.',
    'settings.installed': 'Installed.',
    'settings.version': 'Version',

    'status.offline': 'Offline. The interface still works, solving needs a connection.',
    'status.online': 'Online.',
    'install.button': 'Install',
    'install.ios': 'On iPhone: Share, then Add to Home Screen.',
    'install.done': 'Installed.',
    'error.network': 'Could not reach Google. Check the connection and try again.',
    'error.key': 'Google refused the key. Check it in Settings.',
    'error.quota': 'The key is out of quota for now. Wait, or use a different key.',
    'error.blocked': 'The request was blocked. Try a smaller or clearer photo.',
    'error.safety': 'The model refused this request. Try a different photo.',
    'error.parse': 'The answer came back in a shape this page could not read. Try again.',
    'error.image': 'That file is not an image this browser can read.',
    'error.photo': 'Take a photo of the problem first.'
  },
  ar: {
    'app.name': 'مهندس',
    'app.tagline': 'صوّر مسألة هندسية، واحصل على الحل خطوة بخطوة بالعربية والإنجليزية، ثم تدرّب عليها.',
    'nav.solve': 'الحل',
    'nav.history': 'السجل',
    'nav.settings': 'الإعدادات',
    'lang.switch': 'English',
    'lang.label': 'لغة الواجهة',

    'welcome.title': 'ابدأ بصورة للمسألة',
    'welcome.body': 'ورقة مسائل، دائرة كهربائية، آلية، أو قراءة من مختبر. يقرأ مهندس الصورة، ويحل المسألة خطوة بخطوة، ويشرح كل خطوة بالعربية والإنجليزية، ثم يكتب ثلاثة أسئلة تدريب على المفهوم نفسه.',
    'welcome.keyTitle': 'أولاً: مفتاح Gemini الخاص بك',
    'welcome.keyBody': 'يعمل الحل على Google Gemini بمفتاح تلصقه في الإعدادات. يبقى المفتاح في هذا المتصفح، ولا يُرسل إلينا ولا يُخزَّن في المشروع. وإلى أن تضيف مفتاحاً، يمكنك فتح المثال المحلول لترى شكل الحل.',
    'welcome.getKey': 'احصل على مفتاح من Google AI Studio',
    'welcome.addKey': 'أضف مفتاحك',
    'welcome.example': 'افتح المثال المحلول',

    'solve.drop': 'أفلت صورة هنا',
    'solve.dropSub': 'JPEG أو PNG، مسألة واحدة في كل صورة. تُرسل الصورة إلى Google بمفتاحك ولا تُحفظ في أي مكان آخر.',
    'solve.pick': 'اختر صورة',
    'solve.camera': 'التقط صورة',
    'solve.notes': 'ما لا تُظهره الصورة (اختياري)',
    'solve.notesPlaceholder': 'مثال: المطلوب هو الفرع ب، العارضة من الفولاذ، g = 9.81',
    'solve.run': 'احلل المسألة',
    'solve.running': 'يقرأ الصورة ويحل',
    'solve.runningHint': 'يستغرق هذا من عشر إلى أربعين ثانية على Gemini. تظهر الخطوات كاملة عند وصول الجواب.',
    'solve.again': 'مسألة جديدة',
    'solve.retry': 'حاول مرة أخرى',
    'solve.error': 'فشل الطلب',
    'solve.noKey': 'أضف مفتاح Gemini في الإعدادات أولاً.',
    'solve.sample': 'حل نموذجي، لم يُحل من صورتك',

    'view.both': 'الاثنان',
    'view.english': 'الإنجليزية',
    'view.arabic': 'العربية',
    'view.label': 'اعرض الشرح بـ',

    'solution.problem': 'المسألة',
    'solution.given': 'المعطيات',
    'solution.concept': 'المفهوم',
    'solution.steps': 'الحل',
    'solution.answer': 'الجواب',
    'solution.checks': 'التحقق',
    'solution.assumptions': 'الافتراضات',
    'solution.practice': 'تدريب على المفهوم نفسه',
    'solution.showAnswer': 'أظهر الجواب',
    'solution.hideAnswer': 'أخفِ الجواب',
    'solution.symbol': 'الرمز',
    'solution.value': 'القيمة',
    'solution.unit': 'الوحدة',
    'solution.quantity': 'الكمية',
    'solution.step': 'خطوة',

    'history.title': 'الحلول السابقة',
    'history.empty': 'لا شيء بعد. احلل مسألة وستُحفظ هنا، على هذا الجهاز.',
    'history.open': 'افتح',
    'history.delete': 'احذف',
    'history.clear': 'امسح كل السجل',
    'history.confirmClear': 'هل تحذف كل الحلول المحفوظة على هذا الجهاز؟',
    'history.count': 'محفوظة على هذا الجهاز',

    'settings.title': 'الإعدادات',
    'settings.key': 'مفتاح Gemini',
    'settings.keyHint': 'يبدأ بـ AIza. يُحفظ في هذا المتصفح فقط.',
    'settings.model': 'النموذج',
    'settings.modelHint': 'Flash سريع ومناسب للاستخدام المجاني. Pro أبطأ وأفضل في المسائل الصعبة.',
    'settings.save': 'احفظ',
    'settings.remove': 'احذف المفتاح',
    'settings.test': 'اختبر المفتاح',
    'settings.testing': 'جارٍ الاختبار',
    'settings.testOk': 'المفتاح يعمل.',
    'settings.testBad': 'رُفض هذا المفتاح.',
    'settings.saved': 'محفوظ في هذا المتصفح.',
    'settings.privacy': 'ما يُرسل إلى Google',
    'settings.privacyBody': 'عند الضغط على «احلل المسألة» تُرسل الصورة (بحد أقصى 1600 بكسل)، والملاحظة التي كتبتها إن وُجدت، والتعليمات التي تحدد شكل الجواب، إلى Google Gemini بمفتاحك. ولا يخرج شيء آخر من جهازك: السجل والصور المصغرة والإعدادات تبقى في هذا المتصفح. وتتعامل Google مع الطلب وفق شروط واجهة برمجتها.',
    'settings.danger': 'محفوظ على هذا الجهاز',
    'settings.clearHistory': 'احذف السجل',
    'settings.historySize': 'حجم السجل',
    'settings.install': 'ثبّت التطبيق',
    'settings.installHint': 'ثبّته من قائمة المتصفح، أو اضغط الزر عندما يعرضه المتصفح.',
    'settings.installed': 'مثبَّت.',
    'settings.version': 'الإصدار',

    'status.offline': 'دون اتصال. الواجهة تعمل، والحل يحتاج اتصالاً.',
    'status.online': 'متصل.',
    'install.button': 'تثبيت',
    'install.ios': 'على iPhone: شارك، ثم أضف إلى الشاشة الرئيسية.',
    'install.done': 'تم التثبيت.',
    'error.network': 'تعذّر الوصول إلى Google. تحقق من الاتصال وحاول مرة أخرى.',
    'error.key': 'رفضت Google المفتاح. تحقق منه في الإعدادات.',
    'error.quota': 'نفدت حصة المفتاح مؤقتاً. انتظر أو استخدم مفتاحاً آخر.',
    'error.blocked': 'حُجب الطلب. جرّب صورة أصغر أو أوضح.',
    'error.safety': 'رفض النموذج هذا الطلب. جرّب صورة أخرى.',
    'error.parse': 'وصل الجواب بشكل لم تستطع الصفحة قراءته. حاول مرة أخرى.',
    'error.image': 'هذا الملف ليس صورة يستطيع هذا المتصفح قراءتها.',
    'error.photo': 'صوّر المسألة أولاً.'
  }
};

export const LANGUAGES = ['en', 'ar'];

/** The string for a key, falling back to English so a gap never shows a key. */
export function t(language, key) {
  const table = STRINGS[language] || STRINGS.en;
  if (table[key] !== undefined) return table[key];
  if (STRINGS.en[key] !== undefined) return STRINGS.en[key];
  return key;
}

export function directionOf(language) {
  return language === 'ar' ? 'rtl' : 'ltr';
}
