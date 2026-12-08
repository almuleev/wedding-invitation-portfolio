// Fictional data for the portfolio. No connection to a real event.
export const wedding = {
  names: ['Алексей', 'Анна'],
  date: '2030-06-15T14:00:00+03:00',
  dateLabel: '15 июня 2030',
  venue: 'Дворец торжеств',
  venueSubtitle: 'Демонстрационная площадка',
  address: 'Демо-город, Примерная улица, дом 1',
  venueNote: 'Это вымышленное мероприятие. Адрес и программа приведены для демонстрации интерфейса.',
  mapUrl: '#portfolio-notice',
  theatre: {
    name: 'Камерный театр', subtitle: 'Демонстрационная площадка',
    address: 'Демо-город, Театральная улица, дом 2',
    entrance: 'Условная схема входа для демонстрации.',
    gathering: '17:00', performance: '17:30', mapUrl: '#portfolio-notice',
  },
  phone: '', phoneLabel: 'Контакты скрыты в портфолио',
  rsvpDeadline: '1 июня 2030',
  schedule: [
    { time: '13:30', title: 'Сбор гостей', description: 'Встречаемся у дворца торжеств.', icon: 'glasses' },
    { time: '14:00', title: 'Самое важное «да»', description: 'Церемония регистрации.', icon: 'rings' },
    { time: '17:00', title: 'Встреча в театре', description: 'Собираемся перед праздничной программой.', icon: 'pin' },
    { time: '17:30', title: 'Продолжение истории', description: 'Театральная программа и поздравления.', icon: 'theatre' },
    { time: 'Без спешки', title: 'Праздничный вечер', description: 'Ужин и общение с близкими.', icon: 'moon' },
  ],
  drinks: ['Шампанское', 'Белое вино', 'Красное вино', 'Виски', 'Водка', 'Джин', 'Ром', 'Не пью алкоголь'],
};
