export const WHATSAPP_CONFIG = {
  DISPLAY_NUMBER: "+62 831-7407-8664",
  PHONE_NUMBER: "6283174078664",
  DEFAULT_MESSAGE: "Assalamu'alaikum Kak, saya ingin bertanya mengenai les di Chal Quranic.",
  getLink: (message?: string) => {
    const text = message || "Assalamu'alaikum Kak, saya ingin bertanya mengenai les di Chal Quranic.";
    return `https://wa.me/6283174078664?text=${encodeURIComponent(text)}`;
  }
};
