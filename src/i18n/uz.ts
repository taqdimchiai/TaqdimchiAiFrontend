/**
 * Asosiy lugʻat (oʻzbekcha lotin). Kalitlar toʻplamini shu fayl belgilaydi:
 * `ru.ts` aynan shu kalitlarni beradi, `uz_cyrl` shundan avtomatik olinadi.
 * oʻ, gʻ — U+02BB; tutuq belgisi ʼ — U+02BC.
 */
export const uz = {
  'app.name': 'Taqdimchi',

  'nav.label': 'Asosiy menyu',
  'nav.create': 'Yaratish',
  'nav.library': 'Taqdimotlar',
  'nav.balance': 'Balans',
  'nav.profile': 'Profil',

  'screen.login': 'Kirish',
  'screen.create': 'Yangi taqdimot',
  'screen.deck': 'Taqdimot',
  'screen.library': 'Taqdimotlar',
  'screen.libraryDeck': 'Taqdimot',
  'screen.edit': 'Matnni tahrirlash',
  'screen.profile': 'Profil',
  'screen.balance': 'Balans',
  'screen.payment': 'Toʻlov',

  'todo.lead': 'Bu sahifa hali qurilmoqda.',
  'todo.route': 'Manzil',
  'todo.artboards': 'Dizayn',
  'todo.endpoints': 'API',

  'notFound.title': 'Sahifa topilmadi',
  'notFound.text': 'Bunday sahifa yoʻq. Bosh sahifaga qayting.',
  'notFound.home': 'Bosh sahifaga',

  'session.restoring': 'Sessiya tiklanmoqda',

  'login.heroTitle': 'Taqdimotni AI bilan tayyorlang',
  'login.heroLead':
    'Botdagi hamma narsa endi brauzerda ham: himoya, dars, mustaqil ish — maqsadga moslangan, toʻliq tahrirlanadigan .pptx.',
  'login.heroLeadShort': 'Himoya, dars, mustaqil ish uchun slaydlar — telefoningizda.',
  'login.featureSource': 'Ishingizni yuklang — taqdimot uning oʻzidan yoziladi',
  'login.featurePay': 'Pul faqat fayl tayyor boʻlganda yechiladi',
  'login.featureFree': 'Qayta chizish, PDF va matnni tuzatish — bepul',
  'login.title': 'Telegram orqali kiring',
  'login.lead':
    'Parol kerak emas. Hisobingiz bot bilan bir xil — balans va taqdimotlar shu yerda ham.',
  'login.stepOpen': 'Tugmani bosing — bot ochiladi',
  'login.stepConfirm': 'Botda «Ha, kiraman»ni bosing',
  'login.stepReturn': 'Saytga qayting — u oʻzi ochiladi',
  'login.button': 'Telegram orqali kirish',
  'login.preparing': 'Kirish tayyorlanmoqda',
  'login.waitingTitle': 'Botda tasdiqlang',
  'login.waitingText': '«Ha, kiraman»ni bosganingizdan keyin bu sahifa oʻzi yangilanadi.',
  'login.reopen': 'Bot ochilmadimi? Qayta ochish',
  'login.expired': 'Kirish muddati tugadi. Qaytadan boshlang.',
  'login.declined': 'Kirish botda bekor qilindi.',

  'money.som': '{amount} soʻm',

  'action.retry': 'Qaytadan urinish',

  'error.generic': 'Nimadir xato ketdi. Qaytadan urinib koʻring.',
  'error.network': 'Internet bilan aloqa yoʻq. Ulanishni tekshiring.',
  'error.tooFast': 'Juda tez. Biroz kuting.',
  'error.validation': 'Maʼlumotlar notoʻgʻri toʻldirilgan.',
  'error.textPath': 'Matnning bir qismi saqlanmadi. Sahifani yangilang.',

  'refusal.no_funds': 'Balans yetmaydi. Hisobni toʻldiring.',
  'refusal.busy': 'Oldingi taqdimot hali tayyorlanmoqda. Tugashini kuting.',
  'refusal.wrong_state': 'Bu amal hozir mumkin emas. Sahifani yangilang.',
  'refusal.not_subscribed': 'Davom etish uchun kanalga obuna boʻling.',
  'refusal.needs_document': 'Bu janr uchun ishingiz faylini yuklang.',
  'refusal.bad_request': 'Buyurtmada xato bor. Maydonlarni tekshiring.',
  'refusal.not_found': 'Topilmadi.',
  'refusal.queue_down': 'Navbat vaqtincha ishlamayapti. Keyinroq urinib koʻring.',
  'refusal.topup_unavailable': 'Soʻmda toʻldirish hozir oʻchiq.',
  'refusal.gateway_error': 'Toʻlov tizimi javob bermadi. Keyinroq urinib koʻring.',
  'refusal.unreadable_document': 'Faylni oʻqib boʻlmadi. Boshqa fayl yuklang.',
  'refusal.unreadable_picture': 'Rasmni oʻqib boʻlmadi. Boshqa rasm yuklang.',
  'refusal.no_picture_store': 'Rasm yuklash vaqtincha oʻchiq.',
} as const

export type MessageKey = keyof typeof uz
export type Messages = Record<MessageKey, string>
