/* Voice Dashboard — site settings.
   server: the address of your AI server (the Cloudflare Worker in server/worker.js).
   When it is set, everyone who opens this site gets full AI understanding without entering a key.
   Leave it empty to run in offline mode (short commands only) unless a visitor adds their own key in ⚙. */
window.VD_CONFIG = {
  server: ''
};
