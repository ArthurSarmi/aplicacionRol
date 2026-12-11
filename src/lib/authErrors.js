/**
 * Traduce los errores habituales de Supabase Auth y PostgreSQL
 * a mensajes claros en español de España para la interfaz.
 */
export function traducirErrorAuth(error) {
  if (!error) return 'Ha ocurrido un error inesperado. Inténtalo de nuevo.';

  const mensaje = (error.message || '').toLowerCase();

  if (mensaje.includes('invalid login credentials')) {
    return 'El correo electrónico o la contraseña no son correctos.';
  }
  if (mensaje.includes('email not confirmed')) {
    return 'Aún no has confirmado tu correo electrónico. Revisa tu bandeja de entrada (o la carpeta de spam).';
  }
  if (mensaje.includes('user already registered')) {
    return 'Ya existe una cuenta registrada con ese correo electrónico.';
  }
  if (mensaje.includes('password should be at least')) {
    return 'La contraseña debe tener al menos 6 caracteres.';
  }
  if (mensaje.includes('unable to validate email address') || mensaje.includes('invalid email')) {
    return 'El formato del correo electrónico no es válido.';
  }
  if (mensaje.includes('email rate limit exceeded') || mensaje.includes('rate limit')) {
    return 'Has realizado demasiadas solicitudes seguidas. Espera un minuto antes de volver a intentarlo.';
  }
  if (mensaje.includes('same password') || mensaje.includes('new password should be different')) {
    return 'La nueva contraseña debe ser distinta a la anterior.';
  }
  if (mensaje.includes('auth session missing') || mensaje.includes('invalid refresh token')) {
    return 'Tu sesión de recuperación ha caducado o no es válida. Solicita un nuevo enlace.';
  }
  if (mensaje.includes('provider is not enabled')) {
    return 'Este proveedor de acceso externo aún no está activado en Supabase.';
  }
  if (mensaje.includes('duplicate key') && mensaje.includes('nombre_usuario')) {
    return 'Ese nombre de usuario ya está ocupado. Elige otro distinto.';
  }

  return error.message || 'No se pudo completar la operación. Inténtalo de nuevo.';
}
