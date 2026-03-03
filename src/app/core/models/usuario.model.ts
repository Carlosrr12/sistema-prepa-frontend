export interface Usuario {
  id_usuario: number;
  nombre: string;
  correo: string;
  rol: 'ADMIN' | 'ALUMNO'; // Usamos los mismos ENUM de tu Flask
  puesto?: string; // El '?' significa que puede ser null (como en tu modelo)
  estado: 'ACTIVO' | 'INACTIVO';
}