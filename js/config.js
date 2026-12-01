// Configuración de la tienda.
// La clave publicable se puede ver en la web sin problema:
// las reglas de seguridad de Supabase son las que protegen los datos.
export const SUPABASE_URL = 'https://pchfuwcuywmsrfwboyrz.supabase.co';
export const SUPABASE_KEY = 'sb_publishable_1mubXEX2vmbYweeyovwLcA_Q8bjJ3k7';

// Número de WhatsApp de la tienda: 1 + número de 10 dígitos, sin espacios ni guiones.
export const WHATSAPP = '18293529902';

// Paleta del logo: negro #111014 y rosa #F78BB8 (ver css/estilos.css)

// Nombre y frase de la tienda (se ven en la portada y en la pestaña del navegador).
export const NOMBRE_TIENDA = 'ROSS CREATIONS';
export const FRASE_TIENDA = 'Creamos para ti';

// Instagram de la tienda
export const INSTAGRAM = 'https://www.instagram.com/ross_.creations/';
export const INSTAGRAM_USUARIO = '@ross_.creations';

// Logo original (se usa si en el panel no se ha subido otro)
export const LOGO_ORIGINAL = 'img/logo-512.webp';

// Categorías principales: la parte de la dirección (?c=flores) y el nombre en la base de datos.
export const CATEGORIAS = [
  { slug: 'flores', nombre: 'Flores', prefijo: 'FL', texto: 'Arreglos, ramos y cajas' },
  { slug: 'detalles', nombre: 'Detalles', prefijo: 'DE', texto: 'Bandejas y regalos personalizados' },
  { slug: 'accesorios', nombre: 'Accesorios', prefijo: 'AC', texto: 'Cadenas, pulseras y más' },
];
