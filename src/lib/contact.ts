// Numéro public du site = le bot WhatsApp (pas un numéro d'appel).
// Un clic ouvre WhatsApp directement.
export const WHATSAPP_NUMBER = "41772756199";
export const WHATSAPP_DISPLAY = "+41 77 275 61 99";

export const whatsappUrl = (
  message = "Bonjour, j'aimerais obtenir plus d'informations sur vos services d'assurance.",
) => `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
