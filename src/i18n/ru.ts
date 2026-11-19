import type { Messages } from './uz'

export const ru = {
  'app.name': 'Taqdimchi',

  'nav.label': 'Главное меню',
  'nav.create': 'Создать',
  'nav.library': 'Презентации',
  'nav.balance': 'Баланс',
  'nav.profile': 'Профиль',

  'screen.login': 'Вход',
  'screen.create': 'Новая презентация',
  'screen.deck': 'Презентация',
  'screen.library': 'Презентации',
  'screen.libraryDeck': 'Презентация',
  'screen.edit': 'Редактирование текста',
  'screen.profile': 'Профиль',
  'screen.balance': 'Баланс',
  'screen.payment': 'Оплата',

  'todo.lead': 'Эта страница ещё в разработке.',
  'todo.route': 'Адрес',
  'todo.artboards': 'Дизайн',
  'todo.endpoints': 'API',

  'notFound.title': 'Страница не найдена',
  'notFound.text': 'Такой страницы нет. Вернитесь на главную.',
  'notFound.home': 'На главную',

  'session.restoring': 'Восстанавливаем сессию',

  'money.som': '{amount} сум',

  'action.retry': 'Повторить',

  'error.generic': 'Что-то пошло не так. Попробуйте ещё раз.',
  'error.network': 'Нет связи с интернетом. Проверьте подключение.',
  'error.tooFast': 'Слишком быстро. Подождите немного.',
  'error.validation': 'Данные заполнены неверно.',
  'error.textPath': 'Часть текста не сохранилась. Обновите страницу.',

  'refusal.no_funds': 'Не хватает баланса. Пополните счёт.',
  'refusal.busy': 'Предыдущая презентация ещё готовится. Дождитесь её.',
  'refusal.wrong_state': 'Сейчас это действие недоступно. Обновите страницу.',
  'refusal.not_subscribed': 'Чтобы продолжить, подпишитесь на канал.',
  'refusal.needs_document': 'Для этого жанра загрузите файл работы.',
  'refusal.bad_request': 'В заказе ошибка. Проверьте поля.',
  'refusal.not_found': 'Не найдено.',
  'refusal.queue_down': 'Очередь временно не работает. Попробуйте позже.',
  'refusal.topup_unavailable': 'Пополнение в сумах сейчас недоступно.',
  'refusal.gateway_error': 'Платёжная система не ответила. Попробуйте позже.',
  'refusal.unreadable_document': 'Не удалось прочитать файл. Загрузите другой.',
  'refusal.unreadable_picture': 'Не удалось прочитать картинку. Загрузите другую.',
  'refusal.no_picture_store': 'Загрузка картинок временно отключена.',
} satisfies Messages
