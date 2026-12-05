// Datos de contacto públicos. Se configuran en Vercel; el correo es obligatorio para la política de datos.
export const CONTACTO = {
  responsable: "Jose Duvan Gonzalez Cortes",
  ciudad: "Chiquinquirá, Boyacá, Colombia",
  email: process.env.NEXT_PUBLIC_CONTACTO_EMAIL || "jose93022039@gmail.com",
  // Número con indicativo y sin signos, p. ej. 573001234567. Vacío = no se muestra el botón de WhatsApp.
  whatsapp: (process.env.NEXT_PUBLIC_WHATSAPP || "").replace(/\D/g, ""),
};

export function enlaceWhatsApp(mensaje = "Hola, quiero saber más sobre Nexus Licitaciones") {
  return CONTACTO.whatsapp ? `https://wa.me/${CONTACTO.whatsapp}?text=${encodeURIComponent(mensaje)}` : null;
}
