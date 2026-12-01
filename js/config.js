// Configuración de la tienda.
// La clave publicable se puede ver en la web sin problema:
// las reglas de seguridad de Supabase son las que protegen los datos.
export const SUPABASE_URL = 'https://pchfuwcuywmsrfwboyrz.supabase.co';
export const SUPABASE_KEY = 'sb_publishable_1mubXEX2vmbYweeyovwLcA_Q8bjJ3k7';

// Número de WhatsApp de la tienda: 1 + número de 10 dígitos, sin espacios ni guiones.
export const WHATSAPP = '18293529902';

// Paleta: #AD1457 #EC407A #F8BBD0 #FFF7FA #2D2A32 (ver css/estilos.css)

// Nombre y frase de la tienda (se ven en la portada y en la pestaña del navegador).
export const NOMBRE_TIENDA = 'ROSS CREATIONS';
export const FRASE_TIENDA = 'Flores, detalles y accesorios hechos con cariño';

// Categorías principales: la parte de la dirección (?c=flores) y el nombre en la base de datos.
export const CATEGORIAS = [
  { slug: 'flores', nombre: 'Flores', prefijo: 'FL', texto: 'Arreglos, ramos y cajas' },
  { slug: 'detalles', nombre: 'Detalles', prefijo: 'DE', texto: 'Bandejas y regalos personalizados' },
  { slug: 'accesorios', nombre: 'Accesorios', prefijo: 'AC', texto: 'Cadenas, pulseras y más' },
];
