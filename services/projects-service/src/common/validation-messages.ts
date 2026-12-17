/**
 * Spanish messages of every validation rule of the public API (D-031). The rules and their texts
 * live only here and in the DTOs; the app shows them without knowing any rule.
 */
export const validationMessages = {
  text: (field: string) => `${field} debe ser texto`,
  notEmpty: (field: string) => `${field} no puede estar vacío`,
  maxLength: (field: string, max: number) => `${field} no puede tener más de ${max} caracteres`,
  number: (field: string) => `${field} debe ser un número`,
  positive: (field: string) => `${field} debe ser mayor que 0`,
  min: (field: string, min: number) => `${field} no puede ser menor que ${min}`,
  max: (field: string, max: number) => `${field} no puede ser mayor que ${max}`,
  dateFormat: (field: string) => `${field} debe tener el formato AAAA-MM-DD`,
  calendarDate: (field: string) => `${field} debe ser una fecha que exista en el calendario`,
  unknownField: (property: string) => `El campo ${property} no está permitido`,
  malformedId: (parameter: string) =>
    `El parámetro ${parameter} debe ser un id hexadecimal de 24 caracteres`,
};
