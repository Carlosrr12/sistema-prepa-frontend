export interface Alumno {
  id_alumno: number;
  matricula: string;
  nombre: string;
  apellido: string;
  estatus: 'ACTIVO' | 'BAJA' | 'EGRESADO';
  id_generacion: number;
  id_grupo: number;

  // ✅ ESTOS SON LOS CAMPOS QUE FALTAN Y CAUSAN EL ERROR
  nombre_gen?: string;    // El '?' es porque pueden ser opcionales
  nombre_grupo?: string;
  tieneAdeudo: boolean;   // Este debe ser booleano para que el badge funcione
}

// Aprovecha para dejar lista la interfaz de respuesta del Dashboard
export interface DashboardAdminResponse {
  alumnos: Alumno[];
  generaciones: any[];
  grupos: any[];
}