/**
 * Spanish messages of the errors of the public API that are not about validation (D-031). With
 * validation-messages.ts, they are every text projects-service answers with.
 */
export const errorMessages = {
  projectNotFound: (projectId: string) => `No existe un proyecto con el id ${projectId}`,
  activityNotFound: (projectId: string, activityId: string) =>
    `El proyecto ${projectId} no tiene una actividad con el id ${activityId}`,
  indicatorsUnavailable:
    'Los indicadores no están disponibles porque el servicio de cálculo no respondió. Intenta de nuevo en unos momentos.',
  indicatorsNotCalculated: 'No se pudieron calcular los indicadores por un error interno.',
  unexpected: 'Ocurrió un error inesperado. Intenta de nuevo en unos momentos.',
};
