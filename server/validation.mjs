export const drinks = ['Шампанское', 'Белое вино', 'Красное вино', 'Виски', 'Водка', 'Джин', 'Ром', 'Не пью алкоголь'];

export function validateRsvp(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error('Проверьте данные анкеты.');
  if (input.website) throw new Error('Не удалось отправить анкету.');
  const name = typeof input.name === 'string' ? input.name.trim() : '';
  const comment = typeof input.comment === 'string' ? input.comment.trim() : '';
  if (name.length < 2 || name.length > 120 || !/\p{L}/u.test(name)) throw new Error('Пожалуйста, укажите имя и фамилию (от 2 до 120 символов).');
  if (!['yes', 'no'].includes(input.attendance)) throw new Error('Пожалуйста, укажите, сможете ли вы прийти.');
  if (comment.length > 1000) throw new Error('Комментарий должен быть не длиннее 1000 символов.');
  if (!Array.isArray(input.drinks) || input.drinks.some(d => !drinks.includes(d))) throw new Error('Проверьте выбранные напитки.');
  if (input.registryAttendance !== undefined && typeof input.registryAttendance !== 'boolean') throw new Error('Проверьте выбор посещения ЗАГСа.');
  const selected = [...new Set(input.drinks)];
  if (selected.includes('Не пью алкоголь') && selected.length > 1) throw new Error('Выберите напитки или вариант «Не пью алкоголь».');
  return { name, attendance: input.attendance, registryAttendance: input.attendance === 'yes' && input.registryAttendance === true, drinks: input.attendance === 'yes' ? selected : [], comment };
}
