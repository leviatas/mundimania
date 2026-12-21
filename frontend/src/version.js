/* global __APP_VERSION__, __APP_COMMIT__, __APP_BUILT__ */
// Versión de la página (la arma vite.config.js al construir).
const version = typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : '?';
const commit = typeof __APP_COMMIT__ === 'string' ? __APP_COMMIT__ : '';
const built = typeof __APP_BUILT__ === 'string' ? new Date(__APP_BUILT__) : null;
const fecha = built && !Number.isNaN(built.getTime())
  ? built.toLocaleString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
  : '';

/** Lo que se ve arriba, al lado del logo: "v1.1.0 · b0d3eac" */
export const APP_VERSION_LABEL = `v${version}${commit ? ` · ${commit}` : ''}`;
/** Al pasar el mouse: con la fecha en que se armó esta versión */
export const APP_VERSION_TITLE = `Mundimanía ${APP_VERSION_LABEL}${fecha ? ` (armada el ${fecha})` : ''}`;
